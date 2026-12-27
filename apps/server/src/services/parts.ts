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

/** What has to be discussed in every part before the next one opens. Internal: never shown to the candidate. */
export const SECTIONS = ["testing", "complexity"] as const;
export type Section = (typeof SECTIONS)[number];
/** Covered means discussed, not correct. Incomplete means the candidate confirmed leaving it. */
type SectionStatus = "open" | "partial" | "covered" | "incomplete";

/** The interviewer writes `[[covered:testing]]`, or `[[covered:testing:1]]` for a section of an earlier part. */
export const SECTION_SIGNAL = /\[\[(partial|covered|incomplete):(testing|complexity)(?::(\d))?\]\]/;
export interface SectionSignal {
  status: Exclude<SectionStatus, "open">;
  section: Section;
  /** Counted from 0. Null is the current part. */
  part: number | null;
}
export const toSignal = (match: RegExpExecArray): SectionSignal => ({
  status: match[1] as SectionSignal["status"],
  section: match[2] as Section,
  part: match[3] ? Number(match[3]) - 1 : null,
});

export const leaveQuestion = (section: Section) => `Do you want to leave ${section} incomplete and move on?`;
/** Leaving a section unfinished is the candidate's choice, so it counts only as the answer to that question. */
export const askedToLeave = (section: Section, previousLine: string) => new RegExp(`leave ${section}\\b.*\\bincomplete`, "i").test(previousLine);

type PartsOf = Pick<InterviewSessionDoc, "partIndex" | "parts">;
export function sectionStatus(session: PartsOf, section: Section, part = session.partIndex ?? 0): SectionStatus {
  return (session.parts?.[part]?.sections?.[section] as SectionStatus | undefined) ?? "open";
}
const isClosed = (status: SectionStatus) => status === "covered" || status === "incomplete";
export const unfinishedSections = (session: PartsOf): Section[] => SECTIONS.filter((s) => !isClosed(sectionStatus(session, s)));
export const sectionsLine = (session: PartsOf): string => SECTIONS.map((s) => `${s} ${sectionStatus(session, s)}`).join(", ");

/**
 * Records what the interviewer says it has finished. At most one section
 * closes per reply, so testing and complexity can't be waved through together.
 */
export async function markSections(ctx: ServerContext, session: InterviewSessionDoc, signals: SectionSignal[]): Promise<InterviewSessionDoc> {
  const current = session.partIndex ?? 0;
  let closed = false;
  let doc = session;
  for (const { status, section, part } of signals) {
    const index = part ?? current;
    if (index < 0 || index > current) continue;
    const before = sectionStatus(doc, section, index);
    if (before === status || before === "covered" || (before === "incomplete" && status === "partial")) continue;
    if (isClosed(status) && !isClosed(before)) {
      if (closed) continue;
      closed = true;
    }
    const path = `parts.${index}.sections.${section}`;
    const updated = await InterviewSession.findOneAndUpdate(
      { _id: session._id, status: "in-progress", partIndex: current, [path]: before === "open" ? { $in: ["open", null] } : before },
      { $set: { [path]: status } },
      { returnDocument: "after", lean: true },
    );
    if (!updated) continue;
    doc = updated as unknown as InterviewSessionDoc;
    await appendEvent(doc, "section", { part: index, section, status }, ctx.now());
  }
  return doc;
}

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
  if ((run.kind !== "hidden" && run.kind !== "final") || run.loadError || run.total === 0 || run.passed !== run.total) return;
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
  // The hidden Agent-led design has no way to report sections, so it isn't held to them.
  const reportsSections = session.channel === "text" || session.engine === "server";
  const unfinished = reportsSections ? unfinishedSections(session) : [];
  if (unfinished.length > 0) {
    return refuse(`You can't move on yet. Part ${part.index + 1} still to finish: ${unfinished.join(" and ")}. Carry on with ${unfinished[0]} now, with one question.`);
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
