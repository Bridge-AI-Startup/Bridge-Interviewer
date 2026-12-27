import { model, Schema, type InferSchemaType } from "mongoose";
import {
  DIFFICULTIES,
  END_REASONS,
  LANGUAGES,
  MODE_IDS,
  RECORDING_STATUSES,
  REPORT_STATUSES,
  SESSION_STATUSES,
} from "@interviewer/shared";

const moveSchema = new Schema(
  {
    id: { type: String, required: true },
    kind: { type: String, required: true },
    say: { type: String, required: true },
    phase: { type: String, default: null },
    hintLevel: { type: Number, default: null },
    urgent: { type: Boolean, default: false },
    createdAt: { type: Date, required: true },
    reason: { type: String, default: "" },
  },
  { _id: false },
);

const interviewSessionSchema = new Schema(
  {
    /** Firebase uid of the owner. Every query must filter on it. */
    userId: { type: String, required: true },
    mode: { type: String, enum: MODE_IDS, required: true },
    difficulty: { type: String, enum: DIFFICULTIES, required: true },
    language: { type: String, enum: LANGUAGES },
    status: { type: String, enum: SESSION_STATUSES, required: true, default: "created" },

    problemId: { type: String, default: null },
    /** The problem the person asked for when creating the interview, if any. Used once, at the start. */
    wantedProblemId: { type: String, default: null },
    channel: { type: String, enum: ["voice", "text", null], default: null },
    /** Voice design: see Engine in the shared package. Null is the original. */
    engine: { type: String, enum: ["agent", "server", null], default: null },
    phase: { type: String, default: null },
    /** The part the candidate is on (0 is the problem itself), and what happened in each part reached. */
    partIndex: { type: Number, default: 0 },
    parts: {
      type: [
        {
          _id: false,
          startedAt: { type: Date, default: null },
          /** When this part's hidden tests first all passed. */
          passedAt: { type: Date, default: null },
          /** The interviewer has been told this part passed. */
          announced: { type: Boolean, default: false },
          /** What the interviewer has finished discussing: open, partial, covered or incomplete (left so by the candidate). */
          sections: {
            testing: { type: String, default: "open" },
            complexity: { type: String, default: "open" },
          },
          hintsUsed: { type: Number, default: 0 },
          /** The run that passed it, or the final run if it never passed. */
          run: { type: Schema.Types.Mixed, default: null },
        },
      ],
      default: [],
    },
    startedAt: { type: Date, default: null },
    deadlineAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    endReason: { type: String, enum: [...END_REASONS, null], default: null },

    latestCode: { type: String, default: null },
    latestRun: { type: Schema.Types.Mixed, default: null },
    /** When latestCode last changed, and when it was last written to the evidence log. */
    codeChangedAt: { type: Date, default: null },
    snapshotAt: { type: Date, default: null },
    snapshotDue: { type: Boolean, default: false },
    runCount: { type: Number, default: 0 },
    runLockedUntil: { type: Date, default: null },
    voiceTokens: { type: Number, default: 0 },
    /** Interviewer replies asked for so far, to cap what one interview can cost. */
    replyCount: { type: Number, default: 0 },
    hintsUsed: { type: Number, default: 0 },
    /** The panel beside the code: the interviewer's latest example and the candidate's notes. */
    board: {
      shown: { type: String, default: "" },
      shownAt: { type: Date, default: null },
      version: { type: Number, default: 0 },
      notes: { type: String, default: "" },
    },

    director: {
      pendingMove: { type: moveSchema, default: null },
      lastRunAt: { type: Date, default: null },
      lastActivityAt: { type: Date, default: null },
      phaseStartedAt: { type: Date, default: null },
      warningsSent: { type: [Number], default: [] },
      history: {
        type: [{ at: Date, kind: String, say: String, outcome: String, _id: false }],
        default: [],
      },
    },

    recording: {
      consent: { type: Boolean, default: false },
      status: { type: String, enum: RECORDING_STATUSES, default: "off" },
      chunkCount: { type: Number, default: 0 },
      bytes: { type: Number, default: 0 },
      startedAt: { type: Date, default: null },
      offsetMs: { type: Number, default: null },
      durationMs: { type: Number, default: null },
      storageKey: { type: String, default: null },
      error: { type: String, default: null },
    },

    report: {
      status: { type: String, enum: REPORT_STATUSES, default: "not-started" },
      data: { type: Schema.Types.Mixed, default: null },
      error: { type: String, default: null },
      startedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

interviewSessionSchema.index({ userId: 1, createdAt: -1 });
interviewSessionSchema.index({ status: 1, deadlineAt: 1 });
interviewSessionSchema.index({ "recording.status": 1, endedAt: 1 });

export type InterviewSessionDoc = InferSchemaType<typeof interviewSessionSchema> & {
  _id: { toString(): string };
  createdAt: Date;
};

export const InterviewSession = model("InterviewSession", interviewSessionSchema);
