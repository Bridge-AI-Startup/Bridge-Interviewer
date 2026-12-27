import { model, Schema } from "mongoose";

/** Interviews one person has started on one UTC day. Kept a week, then deleted by the database. */
const usageSchema = new Schema({
  /** "<uid>:<yyyy-mm-dd>" */
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  createdAt: { type: Date, default: () => new Date(), expires: "7d" },
});

export const Usage = model("Usage", usageSchema);
