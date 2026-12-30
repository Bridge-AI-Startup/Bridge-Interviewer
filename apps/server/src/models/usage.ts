import { defineTable } from "../db/store";

/** Interviews one person has started on one UTC day. Rows older than a week are deleted as new ones are made. */
export const Usage = defineTable<{ _id: string; count: number; createdAt: Date }>({
  table: "usage",
  fields: {
    /** "<uid>:<yyyy-mm-dd>" */
    _id: { column: "key", kind: "text" },
    key: { column: "key", kind: "text" },
    count: { column: "count", kind: "int" },
    createdAt: { column: "created_at", kind: "date" },
  },
});
