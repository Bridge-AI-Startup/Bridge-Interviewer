import { defineTable } from "../db/store";
import type { StoredProblem } from "../problems/stored";

/**
 * Problems loaded by scripts/import-problems.ts. `parts` holds StoredPart
 * (problems/stored.ts), written only by that script.
 */
export const Problem = defineTable<StoredProblem>({
  table: "problems",
  fields: {
    _id: { column: "id", kind: "text" },
    title: { column: "title", kind: "text" },
    difficulty: { column: "difficulty", kind: "text" },
    topics: { column: "topics", kind: "text[]" },
    kind: { column: "kind", kind: "text" },
    /** Left out: Python and JavaScript. */
    languages: { column: "languages", kind: "text[]" },
    /** Off the list and never picked, but old interviews on it still open. */
    hidden: { column: "hidden", kind: "bool" },
    parts: { column: "parts", kind: "json" },
  },
  // A problem with no language list means Python and JavaScript.
  revive: (doc) => {
    if (doc.languages == null) delete doc.languages;
    return doc;
  },
});

/** One part's hidden tests with their answers, kept apart so the server doesn't hold them all in memory. */
export const ProblemTests = defineTable<{ _id: string; tests: string }>({
  table: "problem_tests",
  fields: {
    /** "<problem id>:<part index>" */
    _id: { column: "id", kind: "text" },
    /** JSON text, so large numbers come back exactly as saved. */
    tests: { column: "tests", kind: "text" },
  },
});
