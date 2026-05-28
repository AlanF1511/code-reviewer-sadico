import { describe, expect, it } from "vitest";
import { resolveEmotion } from "@/lib/ui/emotion-map";

const personas = ["akari", "hina", "alice"] as const;
const states = ["idle", "loading", "success", "error"] as const;

describe("resolveEmotion", () => {
  it.each(personas)("returns emotion for %s across all review states", (persona) => {
    for (const state of states) {
      const emotion = resolveEmotion(persona, state);
      expect(["normal", "brava", "triste", "maldosa"]).toContain(emotion);
    }
  });

  it("hina loading uses maldosa", () => {
    expect(resolveEmotion("hina", "loading")).toBe("maldosa");
  });

  it("alice loading uses normal", () => {
    expect(resolveEmotion("alice", "loading")).toBe("normal");
  });

  it("akari success with codeAccepted uses triste", () => {
    expect(
      resolveEmotion("akari", "success", { codeAccepted: true })
    ).toBe("triste");
  });

  it("timeout error: alice brava, akari and hina triste", () => {
    expect(
      resolveEmotion("alice", "error", { errorCode: "TIMEOUT" })
    ).toBe("brava");
    expect(
      resolveEmotion("akari", "error", { errorCode: "TIMEOUT" })
    ).toBe("triste");
    expect(
      resolveEmotion("hina", "error", { errorCode: "TIMEOUT" })
    ).toBe("triste");
  });
});
