import { describe, expect, it } from "vitest";
import { codingMode } from "./modes/coding";
import { checkSessionOptions, CreateSessionRequest } from "./session";
import { MODES, getMode, totalMinutes } from "./modes";

describe("mode definitions", () => {
  it("has unique ids, and only coding is live", () => {
    expect(new Set(MODES.map((m) => m.id)).size).toBe(MODES.length);
    expect(MODES.filter((m) => m.status === "live").map((m) => m.id)).toEqual(["coding"]);
  });

  it.each(MODES)("$id has unique phase and rubric ids and fits in 40 minutes", (mode) => {
    expect(new Set(mode.phases.map((p) => p.id)).size).toBe(mode.phases.length);
    expect(new Set(mode.rubric.map((r) => r.id)).size).toBe(mode.rubric.length);
    expect(totalMinutes(mode)).toBeLessThanOrEqual(40);
    expect(mode.phases.every((p) => p.targetMinutes > 0)).toBe(true);
  });

  it("scores coding correctness from tests, not a model", () => {
    expect(codingMode.rubric.find((r) => r.id === "correctness")?.scoredBy).toBe("tests");
  });
});

describe("checkSessionOptions", () => {
  it("requires a supported language for coding", () => {
    expect(checkSessionOptions(codingMode, { mode: "coding", difficulty: "easy" })).toMatch(/language/i);
    expect(checkSessionOptions(codingMode, { mode: "coding", difficulty: "easy", language: "python" })).toBeNull();
  });

  it("rejects a language for modes without one", () => {
    const behavioral = getMode("behavioral");
    expect(checkSessionOptions(behavioral, { mode: "behavioral", difficulty: "easy", language: "python" })).not.toBeNull();
    expect(checkSessionOptions(behavioral, { mode: "behavioral", difficulty: "easy" })).toBeNull();
  });

  it("rejects unknown fields in a request", () => {
    expect(CreateSessionRequest.safeParse({ mode: "coding", difficulty: "easy", extra: 1 }).success).toBe(false);
  });
});
