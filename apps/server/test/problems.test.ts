import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@interviewer/shared";
import { chooseProblem, expectedOutput, getPart, partCount, getProblem, PROBLEMS, readCustomInput, STARTER_PROBLEM_ID, toPublicProblem } from "../src/problems";
import { matches } from "../src/runner/compare";
import { LocalRunner } from "../src/runner/local";

const runner = new LocalRunner();

describe("problem bank", () => {
  it("has 11 problems with unique ids and three hints each", () => {
    expect(PROBLEMS).toHaveLength(11);
    expect(new Set(PROBLEMS.map((p) => p.id)).size).toBe(11);
    for (const p of PROBLEMS) expect(p.hints).toHaveLength(3);
  });

  it("gives a first-timer a problem of the chosen difficulty, with no warm-up", () => {
    expect(chooseProblem("hard", []).difficulty).toBe("hard");
    for (let i = 0; i < 20; i++) expect(chooseProblem("easy", []).difficulty).toBe("easy");
  });

  it("prefers problems the person hasn't seen", () => {
    const hard = PROBLEMS.filter((p) => p.difficulty === "hard").map((p) => p.id);
    for (let i = 0; i < 20; i++) expect(chooseProblem("hard", hard.slice(1)).id).toBe(hard[0]);
  });

  it("never sends hidden tests, hints or solutions to the browser", () => {
    const text = JSON.stringify(toPublicProblem(PROBLEMS[0]!, "python"));
    expect(text).not.toContain("hints");
    expect(text).not.toContain(PROBLEMS[0]!.hints[2]);
    expect(text).not.toContain("seen.setdefault");
  });

  it("gives every problem at least one follow-up part, each with its own function", () => {
    for (const p of PROBLEMS) {
      expect(partCount(p), p.id).toBeGreaterThanOrEqual(2);
      const names = Array.from({ length: partCount(p) }, (_, i) => getPart(p, i).functionName.python);
      expect(new Set(names).size, p.id).toBe(names.length);
      for (const part of p.followUps ?? []) {
        expect(part.hints).toHaveLength(3);
        expect(part.whatsNew.length).toBeGreaterThan(10);
      }
    }
  });

  it("shows the browser only the parts reached so far", () => {
    const problem = PROBLEMS.find((p) => p.id === STARTER_PROBLEM_ID)!;
    expect(toPublicProblem(problem, "python").parts).toHaveLength(1);
    const two = toPublicProblem(problem, "python", 1);
    expect(two.parts.map((p) => p.functionName)).toEqual(["largest_number", "second_largest"]);
    expect(two.parts[1]!.starterCode.python).toContain("def second_largest(nums):");
    expect(JSON.stringify(two)).not.toContain("largest_k");
    expect(JSON.stringify(two)).not.toContain(problem.followUps![0]!.hints[2]);
  });

  for (const problem of PROBLEMS) {
    for (let index = 0; index < partCount(problem); index++) {
      const part = getPart(problem, index);
      for (const language of LANGUAGES) {
        it(`${problem.id} part ${index + 1}: the ${language} reference passes every test`, async () => {
          const cases = [...part.examples.map((e) => e.args), ...part.tests];
          const out = await runner.run({
            sessionId: "t",
            language,
            code: part.reference[language],
            functionName: part.functionName[language],
            cases,
          });
          expect(out.loadError).toBeNull();
          expect(out.results).toHaveLength(cases.length);
          out.results.forEach((r, i) => {
            expect(r.status, `case ${i}: ${r.error ?? ""}`).toBe("ok");
            expect(matches(part.compare, expectedOutput(part, cases[i]!), r.value), `case ${i}`).toBe(true);
          });
        }, 60_000);
      }
    }
  }
});

describe("custom test input", () => {
  const parts = PROBLEMS.flatMap((p) => Array.from({ length: partCount(p) }, (_, i) => getPart(p, i)));

  it("accepts every part's own examples and hidden tests", () => {
    for (const part of parts) {
      expect(part.accepts, part.title).toHaveLength(part.params.length);
      for (const args of [...part.examples.map((e) => e.args), ...part.tests]) {
        const read = readCustomInput(part, args.map((a) => JSON.stringify(a)));
        expect("wrong" in read ? read.wrong : null, part.title).toBeNull();
      }
    }
  });

  it("refuses the wrong kind of value for every part, without throwing", () => {
    for (const part of parts) {
      for (const junk of ["", "null", "{}", "[[[]]]", "1.5", "[null]", "solve()"]) {
        expect("wrong" in readCustomInput(part, part.params.map(() => junk)), `${part.title}: ${junk}`).toBe(true);
      }
      expect("wrong" in readCustomInput(part, [])).toBe(true);
    }
  });

  it("says what is wrong when an input breaks the problem's rules", () => {
    const wrong = (id: string, typed: string[], part = 0) => (readCustomInput(getPart(getProblem(id), part), typed) as { wrong?: string }).wrong;
    expect(wrong("merge-bookings", ["[[1, 3], [5, 2]]"])).toBe("intervals item 2 has a start after its end.");
    expect(wrong("merge-bookings", ["[[1, 2, 3]]"])).toBe("intervals item 1 must be a [start, end] pair.");
    expect(wrong("pair-sum", ["[1, 2]", "9"])).toContain("Here none does");
    expect(wrong("pair-sum", ["[1, 1, 1]", "2"])).toContain("Here 3 do");
    expect(wrong("largest-number", ["[7, 7]"], 1)).toContain("two different values");
    expect(wrong("largest-number", ["[7]", "2"], 2)).toContain("k can't be larger");
    expect(wrong("everyone-elses-product", [JSON.stringify(Array(40).fill(10))])).toContain("32-bit");
    expect(wrong("longest-unique-stretch", ["abc"])).toContain("isn't written as a value");
    expect(readCustomInput(getProblem("longest-unique-stretch"), ["'abc'"])).toEqual({ args: ["abc"] });
  });
});
