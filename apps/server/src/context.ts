import type { Llm } from "./llm";
import type { InterviewSessionDoc } from "./models/interviewSession";
import type { CodeRunner } from "./runner/types";
import type { Storage } from "./storage/types";
import type { VoiceProvider } from "./voice/elevenlabs";

export interface Limits {
  interviewsPerUser: number;
  interviewMinutes: number;
  dailyInterviewLimit: number;
  unlimitedUserIds: string[];
}

/** Everything a request handler needs besides the database. Tests pass fakes. */
export interface ServerContext {
  limits: Limits;
  runner: CodeRunner;
  /** Null when no LLM key is set: scripted fallbacks are used. */
  llm: Llm | null;
  /** Null when ElevenLabs is not set up: interviews run in text mode. */
  voice: VoiceProvider | null;
  storage: Storage;
  signingSecret: string;
  retentionDays: number;
  /** Runs after an interview ends: finishes the recording and writes the report. */
  afterEnd?: (session: InterviewSessionDoc) => Promise<void>;
  now: () => Date;
  /** Tests set this so director work finishes before the request returns. */
  waitForBackground?: boolean;
}
