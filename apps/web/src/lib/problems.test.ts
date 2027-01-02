import type { Difficulty, ProblemSummary, SessionDto } from "@interviewer/shared";
import { describe, expect, it } from "vitest";
import { BUNDLES, idsIn } from "./bundles";
import { choices, filterRows, toggle, toRows } from "./problemFilters";
import { suggest } from "./suggest";
import { recommended, SUGGESTED, upNext } from "./upNext";

const stored = new Set(Object.keys(import.meta.glob("../../../../data/problems/generated/*.json")).map((path) => path.split("/").pop()!.replace(".json", "")));

const problem = (id: string, difficulty: Difficulty, topics: string[], over: Partial<ProblemSummary> = {}): ProblemSummary => ({
  id, title: id, difficulty, topics, kind: "algorithm", companies: ["Google"], languages: ["python", "javascript"], followUps: ["More"], ...over,
});
const problems = [
  problem("hello-world", "easy", ["Hash Table"], { kind: "lesson" }),
  problem("hash-easy", "easy", ["Hash Table"]),
  problem("hash-medium", "medium", ["Hash Table"]),
  problem("group-anagrams", "medium", ["Hash Table"], { companies: ["Stripe"] }),
  problem("hash-hard", "hard", ["Hash Table"], { followUps: [] }),
  problem("pointers", "medium", ["Two Pointers"]),
  problem("window", "medium", ["Sliding Window"], { languages: ["python"] }),
];
const NOW = Date.parse("2026-12-31T12:00:00Z");
const DAY = 24 * 60 * 60_000;

/** A finished interview: which parts passed, the score given and how many days ago. */
function did(id: string, passed: boolean[], score: number, daysAgo = 0, over: Partial<SessionDto> = {}): SessionDto {
  const at = new Date(NOW - daysAgo * DAY).toISOString();
  return {
    mode: "coding", status: "completed", problem: { id }, startedAt: at, endedAt: at, createdAt: at,
    partIndex: passed.length - 1, parts: passed.map((p) => ({ passed: p })),
    report: { status: "ready", error: null, data: { scores: [{ rubricId: "x", score, summary: "" }] } },
    ...over,
  } as unknown as SessionDto;
}
const ask = (sessions: SessionDto[], over = {}) => suggest(problems, sessions, { language: "python", ...over }, NOW);

describe("bundles", () => {
  it("only name problems we have, once each", () => {
    expect(stored.size).toBeGreaterThan(1000);
    for (const { id, problems: ids } of BUNDLES) {
      expect(ids.filter((p) => !stored.has(p)), id).toEqual([]);
      expect(new Set(ids).size, id).toBe(ids.length);
    }
  });

  it("can be cut short only to problems they hold", () => {
    for (const bundle of BUNDLES) {
      for (const cut of bundle.cuts ?? []) {
        const ids = idsIn(bundle, String(cut));
        expect(ids, bundle.id).toHaveLength(cut);
        expect(ids.filter((p) => !bundle.problems.includes(p)), bundle.id).toEqual([]);
        expect(new Set(ids).size, bundle.id).toBe(cut);
      }
      expect(idsIn(bundle, "7")).toBe(bundle.problems);
    }
  });

  it("have the sizes their cards promise", () => {
    expect(Object.fromEntries(BUNDLES.map((b) => [b.id, b.problems.length]))).toEqual({
      core: 75, "new-grad": 20, frontend: 20, backend: 20, "full-stack": 20, data: 25, "machine-learning": 25, infrastructure: 20, quant: 20,
    });
  });
});

describe("suggestions", () => {
  it("start a first visit on a well-known medium problem, with new topics beside it", () => {
    const found = ask([]);
    expect(found.map((s) => [s.kind, s.problem.id])).toEqual([["next", "group-anagrams"], ["new", "pointers"], ["new", "window"]]);
  });

  it("step up after passing every part with good scores, and only then", () => {
    expect(ask([did("hash-medium", [true, true], 5)])[0]).toMatchObject({ problem: { id: "hash-hard" }, reason: expect.stringContaining("harder") });
    expect(ask([did("hash-medium", [true, true], 3)])[0]!.problem.id).toBe("group-anagrams");
    expect(ask([did("hash-medium", [true], 5)])[0]!.problem.id).toBe("group-anagrams");
  });

  it("step down on the same topic after getting stuck on part 1", () => {
    const [next] = ask([did("hash-medium", [false], 2)]);
    expect(next).toMatchObject({ problem: { id: "hash-easy" }, topic: "Hash Table", reason: expect.stringContaining("stuck on part 1 of hash-medium, so here's an easier") });
  });

  it("take a stuck problem's main topic, not its side ones", () => {
    const coins = problem("coins", "medium", ["Array", "Sliding Window", "Hash Table"]);
    expect(suggest([...problems, coins], [did("coins", [false], 2)], { language: "python" }, NOW)[0]!.topic).toBe("Sliding Window");
  });

  it("move on from a topic once a later problem on it is solved", () => {
    const [next] = ask([did("hash-easy", [true], 3), did("hash-medium", [false], 2, 1)]);
    expect(next!.reason).not.toContain("stuck");
  });

  it("offer a failed problem again only after a week or three other interviews", () => {
    const retry = (sessions: SessionDto[]) => ask(sessions).find((s) => s.kind === "retry")?.problem.id;
    expect(retry([did("hash-medium", [false], 2, 6)])).toBeUndefined();
    expect(retry([did("hash-medium", [false], 2, 7)])).toBe("hash-medium");
    const others = [did("pointers", [true], 3), did("window", [true], 3), did("hash-easy", [true], 3)];
    expect(retry([...others, did("hash-medium", [false], 2, 1)])).toBe("hash-medium");
    expect(retry([did("hash-medium", [true], 3), did("hash-medium", [false], 2, 9)])).toBeUndefined();
    expect(retry([did("hash-medium", [false], 2, 1), did("hash-medium", [false], 2, 9)])).toBeUndefined();
  });

  it("never offer lessons, seen problems or ones in another language, and ignore cancelled interviews", () => {
    const found = suggest(problems, [did("group-anagrams", [false], 1, 0, { status: "abandoned" })], { language: "javascript" }, NOW);
    expect(found.map((s) => s.problem.id)).toEqual(["hash-medium", "pointers"]);
  });

  it("prefer well-known problems over the exact level when interviews are close", () => {
    const aced = [did("hash-medium", [true, true], 5)];
    expect(ask(aced, { timeline: "two-weeks" })[0]!.problem.id).toBe("group-anagrams");
    expect(ask(aced, { timeline: "two-weeks" })[0]!.reason).not.toContain("harder");
  });

  it("introduce a new topic with a well-known problem, even off the level", () => {
    const more = [...problems, problem("obscure", "easy", ["Stack"]), problem("min-stack", "medium", ["Stack"]), problem("valid-parentheses", "hard", ["Stack"])];
    const sessions = [did("hash-medium", [false], 2), did("pointers", [true], 3), did("window", [true], 3)];
    expect(suggest(more, sessions, { language: "python" }, NOW).find((s) => s.topic === "Stack")!.problem.id).toBe("valid-parentheses");
  });

  it("cope with nothing left", () => {
    expect(suggest([], [], { language: "python" }, NOW)).toEqual([]);
  });
});

describe("the recommended order", () => {
  const sessions = [did("hash-easy", [true], 4), did("hash-medium", [false], 2, 1)];
  const input = { problems, sessions, language: "python" as const };
  const order = recommended(input).map((p) => p.id);

  it("holds every problem once and opens with Home's suggestions", () => {
    expect([...order].sort()).toEqual(problems.map((p) => p.id).sort());
    expect(order.slice(0, SUGGESTED)).toEqual(upNext({ ...input, count: SUGGESTED }).map((p) => p.id));
  });

  it("puts what was solved last, after what was tried", () => {
    expect(order.at(-1)).toBe("hash-easy");
    const rest = order.slice(SUGGESTED);
    if (rest.includes("hash-medium")) expect(rest.indexOf("hash-medium")).toBe(rest.length - 2);
  });
});

describe("filters", () => {
  const rows = toRows(problems, [did("hash-easy", [true], 4), did("hash-medium", [false], 2, 1)]);
  const ids = (query: string) => filterRows(rows, new URLSearchParams(query)).map((r) => r.problem.id);

  it("read each filter from the address and add them up", () => {
    expect(ids("")).toHaveLength(problems.length);
    expect(ids("q=POINT")).toEqual(["pointers"]);
    expect(ids("status=solved&status=tried")).toEqual(["hash-easy", "hash-medium"]);
    expect(ids("topic=Two+Pointers&topic=Sliding+Window")).toEqual(["pointers", "window"]);
    expect(ids("topic=Hash+Table&difficulty=medium&status=new")).toEqual(["group-anagrams"]);
    expect(ids("style=Stripe")).toEqual(["group-anagrams"]);
    expect(ids("type=lesson")).toEqual(["hello-world"]);
    expect(ids("language=javascript&topic=Sliding+Window")).toEqual([]);
    expect(ids("followups=1&difficulty=hard")).toEqual([]);
    expect(ids("bundle=core")).toEqual(["group-anagrams"]);
    expect(ids("bundle=core&first=15")).toEqual(["group-anagrams"]);
  });

  it("sort, and ignore a sort or bundle that doesn't exist", () => {
    expect(ids("sort=last").slice(0, 2)).toEqual(["hash-easy", "hash-medium"]);
    expect(ids("sort=difficulty&topic=Hash+Table&type=algorithm")).toEqual(["hash-easy", "hash-medium", "group-anagrams", "hash-hard"]);
    expect(ids("sort=toString&bundle=nope")).toHaveLength(problems.length);
  });

  it("count choices, and turn one on and off", () => {
    expect(choices(rows, "difficulty")).toEqual(new Map([["easy", 2], ["medium", 4], ["hard", 1]]));
    const on = toggle(new URLSearchParams("topic=Tree"), "topic", "Graph");
    expect(on.getAll("topic")).toEqual(["Tree", "Graph"]);
    expect(toggle(on, "topic", "Tree").toString()).toBe("topic=Graph");
  });
});
