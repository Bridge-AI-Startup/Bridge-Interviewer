import { z } from "zod";
import { DIFFICULTIES, LANGUAGES, MODE_IDS, type ModeDefinition } from "./modes";
import type { BoardDto } from "./board";
import { ENGINES, type Channel, type Engine } from "./live";
import type { PublicProblem } from "./problems";
import type { Report, ReportStatus } from "./report";
import type { TestRunResult } from "./runs";

export const SESSION_STATUSES = ["created", "in-progress", "completed", "abandoned"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const CreateSessionRequest = z.strictObject({
  mode: z.enum(MODE_IDS),
  difficulty: z.enum(DIFFICULTIES),
  language: z.enum(LANGUAGES).optional(),
  /** A particular problem to be asked, by id. Left out, the server picks one of the difficulty. */
  problemId: z.string().max(80).optional(),
});
export type CreateSessionRequest = z.infer<typeof CreateSessionRequest>;

export const END_REASONS = ["finished", "time", "abandoned", "technical"] as const;
export type EndReason = (typeof END_REASONS)[number];

export const RECORDING_STATUSES = ["off", "recording", "processing", "ready", "failed", "deleted"] as const;
export type RecordingStatus = (typeof RECORDING_STATUSES)[number];

export const StartSessionRequest = z.strictObject({
  channel: z.enum(["voice", "text"]),
  recording: z.boolean(),
  /** Voice only. Left out, the original design is used. */
  engine: z.enum(ENGINES).optional(),
});
export type StartSessionRequest = z.infer<typeof StartSessionRequest>;

export interface SessionDto {
  id: string;
  mode: CreateSessionRequest["mode"];
  difficulty: CreateSessionRequest["difficulty"];
  language: NonNullable<CreateSessionRequest["language"]> | null;
  status: SessionStatus;
  createdAt: string;
  /** Hidden until the interview starts. */
  problem: PublicProblem | null;
  problemTitle: string | null;
  channel: Channel | null;
  engine: Engine | null;
  phase: string | null;
  /** The part the candidate is on: 0 for the problem itself. */
  partIndex: number;
  /** One entry per part reached: whether its hidden tests have passed. */
  parts: { passed: boolean }[];
  startedAt: string | null;
  endedAt: string | null;
  deadlineAt: string | null;
  endReason: EndReason | null;
  latestCode: string | null;
  latestRun: TestRunResult | null;
  hintsUsed: number;
  board: BoardDto;
  recording: { consent: boolean; status: RecordingStatus; offsetMs: number | null; durationMs: number | null };
  report: { status: ReportStatus; data: Report | null; error: string | null };
}

export interface SettingsDto {
  minutesPerInterview: number;
  voiceAvailable: boolean;
  recordingAvailable: boolean;
  /** Which voice designs this server can run. */
  engines: Record<Engine, boolean>;
}

/**
 * Checks options that depend on the mode. Returns a message for the person,
 * or null when the options are fine. Used by both the server and the web app.
 */
export function checkSessionOptions(
  mode: ModeDefinition,
  request: CreateSessionRequest,
): string | null {
  if (!mode.options.difficulties.includes(request.difficulty)) {
    return `${mode.name} interviews do not offer ${request.difficulty} difficulty.`;
  }
  if (mode.options.languages.length > 0) {
    if (!request.language) return "Choose a language.";
    if (!mode.options.languages.includes(request.language)) {
      return `${mode.name} interviews do not support ${request.language}.`;
    }
  } else if (request.language) {
    return `${mode.name} interviews do not use a programming language.`;
  }
  return null;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}
