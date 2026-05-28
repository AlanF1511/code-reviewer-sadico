import { describe, expect, it, vi, afterEach } from "vitest";
import { encodeStreamError } from "@/lib/api/stream-protocol";
import { streamReview } from "@/hooks/useReviewStream";

describe("streamReview", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("throws ReviewApiError when stream contains TIMEOUT marker", async () => {
    const body = `partial${encodeStreamError("TIMEOUT")}`;
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(body));
        controller.close();
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(stream, {
          status: 200,
          headers: { "Content-Type": "text/plain" },
        })
      )
    );

    await expect(
      streamReview(
        { code: "x=1", language: "javascript", persona: "akari" },
        () => {}
      )
    ).rejects.toMatchObject({
      payload: { error: { code: "TIMEOUT" } },
    });
  });

  it("returns clean text on successful stream", async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode("## Abertura\nOk"));
        controller.close();
      },
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(stream, { status: 200 })
      )
    );

    const chunks: string[] = [];
    const result = await streamReview(
      { code: "ok", language: "go", persona: "hina" },
      (t) => chunks.push(t)
    );

    expect(result).toBe("## Abertura\nOk");
    expect(chunks.at(-1)).toBe("## Abertura\nOk");
  });
});
