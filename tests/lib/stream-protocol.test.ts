import { describe, expect, it } from "vitest";
import {
  encodeStreamError,
  parseStreamError,
  stripStreamErrorMarker,
  streamErrorToResponse,
} from "@/lib/api/stream-protocol";

describe("stream-protocol", () => {
  it("encodes and parses TIMEOUT marker", () => {
    const raw = `## Abertura\nOi${encodeStreamError("TIMEOUT")}`;
    expect(parseStreamError(raw)).toBe("TIMEOUT");
    expect(stripStreamErrorMarker(raw)).toBe("## Abertura\nOi");
  });

  it("encodes and parses GROQ_ERROR marker", () => {
    const raw = encodeStreamError("GROQ_ERROR");
    expect(parseStreamError(raw)).toBe("GROQ_ERROR");
    expect(stripStreamErrorMarker(raw)).toBe("");
  });

  it("maps stream error to ErrorResponse shape", () => {
    const r = streamErrorToResponse("TIMEOUT");
    expect(r.code).toBe("TIMEOUT");
    expect(r.message).toContain("demais");
  });
});
