import type { EventType } from "@interviewer/shared";
import { defineTable } from "../db/store";

/** One line of the ordered evidence log for an interview. The report cites these by id. */
export interface InterviewEventDoc {
  /** A number as text; later events have larger ones. */
  _id: string;
  sessionId: string;
  userId: string;
  /** Milliseconds from the start of the interview. */
  t: number;
  type: EventType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>;
  createdAt: Date;
}

export const InterviewEvent = defineTable<InterviewEventDoc>({
  table: "interview_events",
  fields: {
    _id: { column: "id", kind: "serial" },
    sessionId: { column: "session_id", kind: "uuid" },
    userId: { column: "user_id", kind: "text" },
    t: { column: "t", kind: "float" },
    type: { column: "type", kind: "text" },
    data: { column: "data", kind: "json" },
    createdAt: { column: "created_at", kind: "date" },
  },
});
