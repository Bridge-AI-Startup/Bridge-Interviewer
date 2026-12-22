/**
 * The board: a panel beside the code. The interviewer writes examples on it
 * (things that are hard to follow when read aloud), and the candidate has a
 * space below for their own notes. Nothing on it is run or tested.
 */

export const MAX_BOARD_SHOWN = 600;
export const MAX_BOARD_LINES = 12;
export const MAX_BOARD_NOTES = 2000;

export interface BoardDto {
  /** What the interviewer last wrote. Each write replaces the one before. */
  shown: string;
  /** Grows by one each time the interviewer writes, so the screen can tell a new write from a repeat. */
  version: number;
  /** The candidate's own notes. */
  notes: string;
}

/** What the interviewer gets back after writing on the board. */
export interface BoardResult {
  shown: boolean;
  text: string;
}

/** Cleans up what the interviewer wrote: no code fences, no trailing space, within the size limits. */
export function tidyBoard(text: string): string {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .filter((line) => !/^\s*```/.test(line))
    .map((line) => line.replace(/\s+$/, ""));
  while (lines.length && !lines[0]!.trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1]!.trim()) lines.pop();
  return lines.slice(0, MAX_BOARD_LINES).join("\n").slice(0, MAX_BOARD_SHOWN);
}
