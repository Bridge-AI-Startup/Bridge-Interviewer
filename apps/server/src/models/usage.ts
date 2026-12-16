import { model, Schema } from "mongoose";

/** Interviews each person has started. `used` never goes above the cap. */
const userUsageSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  used: { type: Number, required: true, default: 0 },
});
export const UserUsage = model("UserUsage", userUsageSchema);

/** Interviews started site-wide per UTC day, for the daily limit. */
const dailyUsageSchema = new Schema({
  day: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
});
export const DailyUsage = model("DailyUsage", dailyUsageSchema);
