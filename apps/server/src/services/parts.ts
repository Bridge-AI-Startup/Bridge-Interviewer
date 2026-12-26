import { type Language, type TestRunResult } from "@interviewer/shared";
import type { ServerContext } from "../context";
import { InterviewSession, type InterviewSessionDoc } from "../models/interviewSession";
import { expectedOutput, formatInput, formatOutput, getPart, getProblem, partCount, type PartDef } from "../problems";
import { appendEvent } from "./events";

/**
 * A problem is prepared in parts. The candidate works on one part at a time;
 * the interviewer moves them to the next once the current part's hidden tests
 * pass. The statement on screen, the tests that run, the interviewer's view
 * and the report all read the current part from here, so they always agree.
 */

/** A new part isn't started with less time than this left. */
export const MIN_PART_MS = 5 * 60_000;
/** With this little time left, the interview is wrapping up. */
export const WRAP_UP_MS = 3 * 60_000;

export interface CurrentPart {
  index: number;
  def: PartDef;
  /** Parts in this problem, counting the problem itself. */
  count: number;
  passed: boolean;
  startedAt: Date | null;
  hasNext: boolean;
}

export function currentPart(session: Pick<InterviewSessionDoc, "problemId" | "partIndex" | "parts" | "startedAt">): CurrentPart {
  const problem = getProblem(session.problemId!);
  const count = partCount(problem);
  const index = Math.min(Math.max(session.partIndex ?? 0, 0), count - 1);
  const state = session.parts?.[index];
  return {
    index,
    def: getPart(problem, index),
    count,
    passed: Boolean(state?.passedAt),
    startedAt: state?.startedAt ?? (index === 0 ? (session.startedAt ?? null) : null),
    hasNext: index + 1 < count,
  };
}

/** Whether another part is prepared and there is time to start it. */
export function canStartNext(session: InterviewSessionDoc, now: Date): boolean {
  return currentPart(session).hasNext && (!session.deadlineAt || session.deadlineAt.getTime() - now.getTime() >= MIN_PART_MS);
}

/** Records the first time the current part's hidden tests all pass. */
export async function notePartRun(session: InterviewSessionDoc, run: TestRunResult, now: Date): Promise<void> {
  if (run.kind === "examples" || run.loadError || run.total === 0 || run.passed !== run.total) return;
  const index = run.part ?? 0;
  if (index !== (session.partIndex ?? 0)) return;
  await InterviewSession.updateOne(
    { _id: session._id, [`parts.${index}.passedAt`]: null },
    { $set: { [`parts.${index}.passedAt`]: now, [`parts.${index}.run`]: { kind: run.kind, passed: run.passed, total: run.total } } },
  );
}

/** A part as the interviewer needs it: what the candidate now sees, plus private notes. */
export function partBrief(part: PartDef, index: number, language: Language, hasNext: boolean): string {
  const examples = part.examples
    .map((e) => `- ${formatInput(part, e.args, language)} → ${formatOutput(expectedOutput(part, e.args), language)}`)
    .join("\n");
  return [
    `Part ${index + 1}: ${part.title}`,
    ...(part.whatsNew ? [`What's new: ${part.whatsNew}`] : []),
    part.statement,
    `They write a function named ${part.functionName[language]}(${part.params.join(", ")}).`,
    `Examples:\n${examples}`,
    "Private notes for this part (never read these out):",
    `Expected approach: ${part.expectedApproach}`,
    `Target complexity: ${part.complexity.time} time, ${part.complexity.space} space.`,
    `Common mistakes: ${part.commonMistakes.join(" ")}`,
    hasNext ? "A further part is prepared after this one." : "This is the last part.",
  ].join("\n");
}

export interface Advance {
  advanced: boolean;
  /** For the interviewer. */
  text: string;
  session: InterviewSessionDoc;
}

/**
 * Moves the candidate to the next part, if the current one has passed and
 * there is time. Safe to call twice: only one call moves, and the second is
 * told the part already changed.
 */
export async function advancePart(ctx: ServerContext, session: InterviewSessionDoc): Promise<Advance> {
  const now = ctx.now();
  const part = currentPart(session);
  const refuse = (text: string): Advance => ({ advanced: false, text, session });
  if (session.status !== "in-progress") return refuse("The interview has ended.");
  if (!part.hasNext) {
    return refuse("There is no further part: this was the last one. Wrap up when the discussion is done; finishing early is fine.");
  }
  if (!part.passed) {
    return refuse(`You can't move on yet: part ${part.index + 1}'s hidden tests haven't all passed. Stay on this part.`);
  }
  if (session.deadlineAt && session.deadlineAt.getTime() - now.getTime() < MIN_PART_MS) {
    return refuse("Too little time is left to start another part. Wrap up this one instead.");
  }

  const next = part.index + 1;
  const moved = await InterviewSession.findOneAndUpdate(
    { _id: session._id, status: "in-progress", partIndex: part.index, [`parts.${part.index}.passedAt`]: { $type: "date" } },
    {
      // The interviewer's example on the board belonged to the part just finished; the candidate's notes stay.
      $set: { partIndex: next, hintsUsed: 0, latestRun: null, "director.lastActivityAt": now, "board.shown": "", "board.shownAt": null },
      $inc: { "board.version": 1 },
      $push: { parts: { startedAt: now, passedAt: null, announced: false, hintsUsed: 0, run: null } },
    },
    { returnDocument: "after", lean: true },
  );
  if (!moved) {
    const fresh = (await InterviewSession.findById(session._id).lean<InterviewSessionDoc>()) ?? session;
    return { advanced: false, text: "The part has already changed. Look at the current part and carry on from there.", session: fresh };
  }
  const doc = moved as unknown as InterviewSessionDoc;
  // Hints are counted per part; keep how many the finished part used.
  await InterviewSession.updateOne({ _id: session._id }, { $set: { [`parts.${part.index}.hintsUsed`]: session.hintsUsed ?? 0 } });
  const def = getPart(getProblem(doc.problemId!), next);
  await appendEvent(doc, "part-change", { from: part.index, to: next, title: def.title }, now);
  const brief = partBrief(def, next, doc.language!, next + 1 < part.count);
  return {
    advanced: true,
    text: `The candidate's screen now shows the next part, and a starting function for it has been added below their code. Introduce it in a sentence or two, then let them read it and ask questions.\n\n${brief}`,
    session: doc,
  };
}
