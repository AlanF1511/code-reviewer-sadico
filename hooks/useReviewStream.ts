"use client";

import type { ReviewRequest, ErrorResponse } from "@/lib/api/schemas";
import {
  parseStreamError,
  stripStreamErrorMarker,
  streamErrorToResponse,
} from "@/lib/api/stream-protocol";

export class ReviewApiError extends Error {
  constructor(public readonly payload: ErrorResponse) {
    super(payload.error.message);
    this.name = "ReviewApiError";
  }
}

function throwIfStreamError(raw: string): void {
  const code = parseStreamError(raw);
  if (!code) return;
  const { code: errorCode, message } = streamErrorToResponse(code);
  throw new ReviewApiError({
    error: { code: errorCode, message },
  });
}

export async function streamReview(
  payload: ReviewRequest,
  onChunk: (accumulated: string) => void,
  signal?: AbortSignal
): Promise<string> {
  let res: Response;
  try {
    res = await fetch("/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ReviewApiError({
        error: {
          code: "TIMEOUT",
          message: "Requisição cancelada ou expirada.",
        },
      });
    }
    throw new ReviewApiError({
      error: {
        code: "GROQ_ERROR",
        message: "Falha de rede ao contactar o servidor.",
      },
    });
  }

  if (!res.ok) {
    const err = (await res.json()) as ErrorResponse;
    throw new ReviewApiError(err);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new ReviewApiError({
      error: {
        code: "GROQ_ERROR",
        message: "Resposta sem stream.",
      },
    });
  }

  const decoder = new TextDecoder();
  let raw = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      raw += decoder.decode(value, { stream: true });
      throwIfStreamError(raw);
      onChunk(stripStreamErrorMarker(raw));
    }
  } catch (err) {
    if (err instanceof ReviewApiError) throw err;
    throw new ReviewApiError({
      error: {
        code: "GROQ_ERROR",
        message: "Conexão com o stream foi interrompida.",
      },
    });
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* ignore */
    }
  }

  throwIfStreamError(raw);
  return stripStreamErrorMarker(raw);
}
