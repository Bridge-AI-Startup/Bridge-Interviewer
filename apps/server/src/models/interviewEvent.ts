import { model, Schema, type InferSchemaType } from "mongoose";
import { EVENT_TYPES } from "@interviewer/shared";

/** The ordered evidence log for one interview. The report cites these by id. */
const interviewEventSchema = new Schema({
  sessionId: { type: Schema.Types.ObjectId, required: true },
  userId: { type: String, required: true },
  /** Milliseconds from the start of the interview. */
  t: { type: Number, required: true },
  type: { type: String, enum: EVENT_TYPES, required: true },
  data: { type: Schema.Types.Mixed, required: true },
  createdAt: { type: Date, default: () => new Date() },
});

interviewEventSchema.index({ sessionId: 1, t: 1 });

export type InterviewEventDoc = InferSchemaType<typeof interviewEventSchema> & { _id: { toString(): string } };

export const InterviewEvent = model("InterviewEvent", interviewEventSchema);
