import {
  MAX_BOARD_NOTES,
  MAX_BOARD_SHOWN,
  tidyBoard,
  type BoardResult,
} from "@interviewer/shared";
import { z } from "zod";
import type { ServerContext } from "../context";
import { HttpError } from "../errors";
import {
  InterviewSession,
  type InterviewSessionDoc,
} from "../models/interviewSession";
import { appendEvent } from "./events";
import { loadOwned } from "./sessions";

/**
 * The board beside the code. The interviewer puts an example on it instead of
 * reading symbols aloud; the candidate keeps notes under it. Both sides are in
 * the record the interviewer reads, and each write by the interviewer is in
 * the evidence log.
 */

const ShowBody = z.strictObject({ text: z.string().max(MAX_BOARD_SHOWN * 4) });
const NotesBody = z.strictObject({ notes: z.string().max(MAX_BOARD_NOTES) });

/** Puts text on the board for the interviewer, replacing what it wrote before. */
export async function showOnBoard(
  ctx: ServerContext,
  session: InterviewSessionDoc,
  raw: string,
): Promise<BoardResult> {
  if (session.status !== "in-progress")
    return { shown: false, text: "The interview has ended." };
  const text = tidyBoard(raw);
  if (!text)
    return { shown: false, text: "Nothing was written: the text was empty." };
  if (text === (session.board?.shown ?? "")) {
    return {
      shown: true,
      text: "That is already on the board. Refer to it out loud; don't read the symbols.",
    };
  }
  const now = ctx.now();
  await InterviewSession.updateOne(
    { _id: session._id, status: "in-progress" },
    {
      $set: { "board.shown": text, "board.shownAt": now },
      $inc: { "board.version": 1 },
    },
  );
  await appendEvent(session, "board", { by: "interviewer", text }, now);
  return {
    shown: true,
    // Said once: an agent that already pointed at the board while calling the tool must not say it again.
    text: "It's on the board now, beside their code. If you already told them to look at it in this turn, don't repeat yourself: stop there, or add only what you haven't said. Otherwise point them to it out loud, without reading the symbols.",
  };
}

/** The agent's show_on_board tool. */
export async function showBoard(
  ctx: ServerContext,
  userId: string,
  id: string,
  body: unknown,
) {
  const { text } = ShowBody.parse(body);
  return { result: await showOnBoard(ctx, await loadOwned(userId, id), text) };
}

/** The candidate's own notes, saved as they type. */
export async function saveBoardNotes(
  userId: string,
  id: string,
  body: unknown,
) {
  const { notes } = NotesBody.parse(body);
  const session = await loadOwned(userId, id);
  if (session.status !== "in-progress")
    throw new HttpError(
      409,
      "not_in_progress",
      "This interview isn't in progress.",
    );
  await InterviewSession.updateOne(
    { _id: session._id },
    { $set: { "board.notes": notes } },
  );
  return { saved: true };
}
