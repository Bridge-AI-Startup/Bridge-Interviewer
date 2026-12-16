import { model, Schema, type InferSchemaType } from "mongoose";
import { DIFFICULTIES, LANGUAGES, MODE_IDS, SESSION_STATUSES } from "@interviewer/shared";

const interviewSessionSchema = new Schema(
  {
    /** Firebase uid of the owner. Every query must filter on it. */
    userId: { type: String, required: true },
    mode: { type: String, enum: MODE_IDS, required: true },
    difficulty: { type: String, enum: DIFFICULTIES, required: true },
    language: { type: String, enum: LANGUAGES },
    status: { type: String, enum: SESSION_STATUSES, required: true, default: "created" },
  },
  { timestamps: true },
);

interviewSessionSchema.index({ userId: 1, createdAt: -1 });

export type InterviewSessionDoc = InferSchemaType<typeof interviewSessionSchema> & {
  _id: { toString(): string };
};

export const InterviewSession = model("InterviewSession", interviewSessionSchema);
