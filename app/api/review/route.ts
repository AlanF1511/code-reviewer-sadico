import Groq from "groq-sdk";
import { buildMessages } from "@/lib/groq/stream-review";
import { checkRateLimit } from "@/lib/api/rate-limit";
import {
  encodeStreamError,
  type StreamErrorCode,
} from "@/lib/api/stream-protocol";
import { ReviewRequestSchema, type ErrorResponse } from "@/lib/api/schemas";

export const runtime = "nodejs";
export const maxDuration = 45;

const isProd = process.env.NODE_ENV === "production";

function getClientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

function jsonError(status: number, body: ErrorResponse): Response {
  return Response.json(body, { status });
}

function closeStreamWithError(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  code: StreamErrorCode
) {
  controller.enqueue(encoder.encode(encodeStreamError(code)));
  controller.close();
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = await checkRateLimit(ip);
    if (!rl.success) {
      return jsonError(429, {
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: "Chega por agora. 15 reviews por hora — volta depois.",
          retryAfterSeconds: rl.retryAfter,
        },
      });
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError(400, {
        error: {
          code: "VALIDATION_ERROR",
          message: "Corpo da requisição inválido.",
        },
      });
    }

    const parsed = ReviewRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(400, {
        error: {
          code: "VALIDATION_ERROR",
          message: "Snippet inválido. Verifique código, linguagem e personagem.",
        },
      });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return jsonError(500, {
        error: {
          code: "INTERNAL_ERROR",
          message: "Servidor sem chave Groq configurada.",
        },
      });
    }

    const groq = new Groq({ apiKey });
    const messages = buildMessages(parsed.data);

    let completion;
    try {
      completion = await groq.chat.completions.create({
        model: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
        messages,
        stream: true,
        temperature: 0.6,
        max_tokens: 2048,
      });
    } catch {
      return jsonError(502, {
        error: {
          code: "GROQ_ERROR",
          message: "Falha ao contactar o modelo. Tente novamente.",
        },
      });
    }

    const encoder = new TextEncoder();
    const timeoutMs = 45_000;
    const started = Date.now();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of completion) {
            if (Date.now() - started > timeoutMs) {
              closeStreamWithError(controller, encoder, "TIMEOUT");
              return;
            }
            const text = chunk.choices[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(text));
          }
          controller.close();
        } catch {
          closeStreamWithError(controller, encoder, "GROQ_ERROR");
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Review-Persona": parsed.data.persona,
      },
    });
  } catch (err) {
    if (!isProd && err instanceof Error) {
      console.error("[review] unexpected", err.message);
    }
    return jsonError(500, {
      error: {
        code: "INTERNAL_ERROR",
        message: "Erro interno. Tente novamente.",
      },
    });
  }
}
