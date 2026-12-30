import type { BillingProvider } from "./billing/stripe";
import type { Llm } from "./llm";
import type { InterviewSessionDoc } from "./models/interviewSession";
import type { CodeRunner } from "./runner/types";
import type { Storage } from "./storage/types";
import type { VoiceProvider } from "./voice/elevenlabs";

export interface Limits {
  interviewMinutes: number;
  /** Per person, per UTC day. */
  interviewsPerDay: number;
  /** Spoken interviews a free account can start at any pace. After them it gets one a week. */
  freeSpokenInterviews: number;
}

/** Everything a request handler needs besides the database. Tests pass fakes. */
export interface ServerContext {
  limits: Limits;
  runner: CodeRunner;
  /** Null when no LLM key is set: scripted fallbacks are used. */
  llm: Llm | null;
  /** Null when ElevenLabs is not set up: interviews run in text mode. */
  voice: VoiceProvider | null;
  /** Null when Stripe is not set up: nobody can subscribe, and the free limits still apply. */
  billing: BillingProvider | null;
  /** Off by default: spoken interviews are Server-led only. On, a request may also ask for Agent-led or the original design. */
  tryoutVoiceDesigns?: boolean;
  /** Off by default: screen recording is archived. */
  recordingEnabled: boolean;
  storage: Storage;
  signingSecret: string;
  retentionDays: number;
  /** Runs after an interview ends: finishes the recording and writes the report. */
  afterEnd?: (session: InterviewSessionDoc) => Promise<void>;
  now: () => Date;
  /** Tests set this so director work finishes before the request returns. */
  waitForBackground?: boolean;
  /** Server-led: the longest a reply waits for the candidate's typing to pause. Tests set 0. */
  typingWaitMs?: number;
}
