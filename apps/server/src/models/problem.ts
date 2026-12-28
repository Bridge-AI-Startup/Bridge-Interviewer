import { DIFFICULTIES, LANGUAGES } from "@interviewer/shared";
import { model, Schema } from "mongoose";
import { PROBLEM_KINDS } from "../problems/types";

/**
 * Problems loaded by scripts/import-problems.ts. Their text must never be committed:
 * the repo is public. `parts` holds StoredPart (problems/stored.ts), written only by that script.
 */
const problemSchema = new Schema({
  _id: { type: String, required: true },
  title: { type: String, required: true },
  difficulty: { type: String, enum: DIFFICULTIES, required: true },
  topics: { type: [String], default: [] },
  kind: { type: String, enum: PROBLEM_KINDS, default: "algorithm" },
  /** Left out: Python and JavaScript. */
  languages: { type: [{ type: String, enum: LANGUAGES }], default: undefined },
  /** Off the list and never picked, but old interviews on it still open. */
  hidden: { type: Boolean, default: false },
  parts: { type: Schema.Types.Mixed, required: true },
});
export const Problem = model("Problem", problemSchema);

/** One part's hidden tests with their answers, kept apart so the server doesn't hold them all in memory. */
const problemTestsSchema = new Schema({
  /** "<problem id>:<part index>" */
  _id: { type: String, required: true },
  /** JSON text: MongoDB rejects some keys and rewrites some numbers. */
  tests: { type: String, required: true },
});
export const ProblemTests = model("ProblemTests", problemTestsSchema);
