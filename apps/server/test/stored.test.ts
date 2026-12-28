import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { Problem, ProblemTests } from "../src/models/problem";
import { chooseProblem, getProblem } from "../src/problems";
import { loadProblems, type StoredPart, type StoredProblem } from "../src/problems/stored";
import { checkAnswer, matches } from "../src/runner/compare";
import { as, makeApp, useTestDatabase } from "./helpers";

useTestDatabase();

// Made up for this test. Imported text must never appear in the repo.
const part: StoredPart = {
  title: "Halve It",
  statement: "Return half of `n`, which is even.",
  params: [{ name: "n", type: "int" }],
  functionName: "halveIt",
  examples: [{ args: [4], expected: 2 }],
  compare: "exact",
  inputRules: 'def check_input(n):\n    if n == 666:\n        while True: pass\n    return None if n % 2 == 0 else "n must be even."\n',
  expectedApproach: "SECRET-APPROACH",
  commonMistakes: ["Rounding."],
  hints: ["SECRET-HINT", "b", "c"],
  complexity: { time: "O(1)", space: "O(1)" },
  reference: { python: "def halveIt(n):\n    return n // 2\n", javascript: "function halveIt(n) { return n / 2; }" },
};
const stored = (id: string, over: Partial<StoredProblem> = {}): StoredProblem => ({ _id: id, title: "Halve It", difficulty: "hard", topics: ["Math"], hidden: false, parts: [part], ...over });
const app = makeApp();

async function start(problemId: string) {
  const made = await request(app).post("/api/sessions").set(as("alice")).send({ mode: "coding", difficulty: "easy", language: "python", problemId });
  if (made.status !== 201) return made;
  return request(app).post(`/api/sessions/${made.body.session.id}/start`).set(as("alice")).send({ channel: "text", recording: false });
}

describe("problems from the database", () => {
  beforeAll(async () => {
    await Problem.create([stored("halve-it"), stored("old-halve", { hidden: true })]);
    await ProblemTests.create({ _id: "halve-it:0", tests: JSON.stringify([{ args: [10], expected: 5 }, { args: [98765432], expected: 49382716 }]) });
    expect(await loadProblems()).toBe(2);
  });

  it("lists them with topics, and leaves out hidden ones", async () => {
    const { problems } = (await request(app).get("/api/problems").set(as("alice"))).body;
    expect(problems).toHaveLength(12);
    expect(problems.find((p: { id: string }) => p.id === "halve-it")).toEqual({ id: "halve-it", title: "Halve It", difficulty: "hard", topics: ["Math"], followUps: [] });
    expect(getProblem("old-halve").title).toBe("Halve It");
    expect((await start("old-halve")).status).toBe(400);
    for (let i = 0; i < 50; i++) expect(chooseProblem("hard", ["halve-it"]).id).not.toBe("old-halve");
  });

  it("runs a full interview without sending tests, hints or solutions to the browser", async () => {
    const started = await start("halve-it");
    const id = started.body.session.id;
    const run = (body: object) => request(app).post(`/api/sessions/${id}/runs`).set(as("alice")).send(body);
    const right = part.reference.python;

    const hidden = await run({ code: right, kind: "hidden" });
    expect(hidden.body.run).toMatchObject({ passed: 2, total: 2 });
    const wrong = await run({ code: "def halveIt(n):\n    return 2\n", kind: "hidden" });
    expect(wrong.body.run).toMatchObject({ passed: 0, total: 2 });
    for (const res of [started, hidden, wrong]) expect(res.text).not.toMatch(/SECRET|n \/\/ 2|49382716|98765432/);

    const custom = await run({ code: "def halveIt(n):\n    return 0\n", kind: "custom", input: ["20"] });
    expect(custom.body.run.cases[0]).toMatchObject({ status: "failed", expected: "10", actual: "0" });
    const say = async (input: string) => {
      const res = await run({ code: right, kind: "custom", input: [input] });
      expect(res.status).toBe(400);
      return res.body.error.message;
    };
    expect(await say("3")).toBe("n must be even.");
    expect(await say('"x"')).toBe("n must be a whole number.");
    expect(await say("666")).toContain("too long");

    const ended = await request(app).post(`/api/sessions/${id}/end`).set(as("alice")).send({ reason: "finished" });
    expect(ended.body.session.latestRun).toMatchObject({ passed: 3, total: 3 });
  }, 30_000);
});

describe("comparing answers", () => {
  it("allows small differences in decimals only", () => {
    expect(matches("approx", [1.5, [2]], [1.500001, [2]])).toBe(true);
    expect(matches("approx", 1.5, 1.51)).toBe(false);
    expect(matches("approx", [1], [1, 1])).toBe(false);
    expect(matches("approx", 0, null)).toBe(false);
  });

  it("asks the problem's own checker, and treats a broken or endless one as wrong", () => {
    const any = "function check(args, expected, actual) { return args[0].includes(actual); }";
    expect(checkAnswer(any, [[1, 2]], 1, 2)).toBe(true);
    expect(checkAnswer(any, [[1, 2]], 1, 3)).toBe(false);
    expect(checkAnswer("function check() { return 1; }", [], 1, 1)).toBe(false);
    expect(checkAnswer("function check(a, e, x) { return x.y.z; }", [], 1, undefined)).toBe(false);
    expect(checkAnswer("function check() { for (;;); }", [], 1, 1)).toBe(false);
  });
});
