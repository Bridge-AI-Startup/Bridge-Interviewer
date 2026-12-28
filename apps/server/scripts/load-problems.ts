/**
 * Copies the finished problems in data/problems/generated into your database. Free, and safe to run again.
 * Restart the server afterwards.
 *   npm run load:problems -w @interviewer/server
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { loadConfig } from "../src/config";
import { saveProblem } from "../src/problems/stored";

const folder = path.resolve(import.meta.dirname, "../../../data/problems/generated");
await mongoose.connect(loadConfig().MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
const files = readdirSync(folder).filter((f) => f.endsWith(".json"));
for (const file of files) await saveProblem(JSON.parse(readFileSync(path.join(folder, file), "utf8")));
await mongoose.disconnect();
console.log(`${files.length} problems loaded. Restart the server to show them.`);
