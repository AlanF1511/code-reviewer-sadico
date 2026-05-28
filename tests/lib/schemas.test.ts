import { describe, expect, it } from "vitest";
import { ReviewRequestSchema } from "@/lib/api/schemas";

describe("ReviewRequestSchema", () => {
  const valid = {
    code: "const x = 1;",
    language: "typescript" as const,
    persona: "hina" as const,
  };

  it("accepts valid payload", () => {
    expect(ReviewRequestSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects empty code", () => {
    expect(
      ReviewRequestSchema.safeParse({ ...valid, code: "" }).success
    ).toBe(false);
  });

  it("rejects overflow 8001 chars", () => {
    expect(
      ReviewRequestSchema.safeParse({
        ...valid,
        code: "x".repeat(8001),
      }).success
    ).toBe(false);
  });

  it("rejects invalid persona", () => {
    expect(
      ReviewRequestSchema.safeParse({ ...valid, persona: "yuki" }).success
    ).toBe(false);
  });
});
