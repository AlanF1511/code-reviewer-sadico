import { describe, expect, it, vi, beforeEach } from "vitest";
import { ReviewRequestSchema } from "@/lib/api/schemas";

vi.mock("groq-sdk", () => {
  return {
    default: class Groq {
      chat = {
        completions: {
          create: async function* () {
            yield { choices: [{ delta: { content: "## Abertura\nRoast." } }] };
            yield { choices: [{ delta: { content: "\n## Problemas\n1. ok" } }] };
          },
        },
      };
    },
  };
});

vi.mock("@/lib/groq/stream-review", () => ({
  buildMessages: () => [{ role: "system", content: "test" }],
}));

describe("POST /api/review contract", () => {
  beforeEach(() => {
    process.env.GROQ_API_KEY = "test-key";
  });

  it("validates request schema before route logic", () => {
    const bad = ReviewRequestSchema.safeParse({
      code: "",
      language: "javascript",
      persona: "akari",
    });
    expect(bad.success).toBe(false);
  });

  it("returns text/plain stream on success", async () => {
    const { POST } = await import("@/app/api/review/route");
    const req = new Request("http://localhost/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "console.log(1)",
        language: "javascript",
        persona: "alice",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/plain");
    expect(res.headers.get("Cache-Control")).toBe("no-cache, no-transform");

    const reader = res.body?.getReader();
    expect(reader).toBeDefined();
    const decoder = new TextDecoder();
    let text = "";
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value);
      }
    }
    expect(text.length).toBeGreaterThan(0);
  });

  it("returns 400 for invalid body", async () => {
    const { POST } = await import("@/app/api/review/route");
    const req = new Request("http://localhost/api/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "", language: "javascript", persona: "akari" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });
});
