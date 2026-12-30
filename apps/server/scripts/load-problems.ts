/**
 * Copies the finished problems in data/problems/generated into your database. Free, and safe to run again.
 * Restart the server afterwards.
 *   npm run load:problems -w @interviewer/server
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadConfig } from "../src/config";
import { closeDatabase, connectDatabase } from "../src/db/pool";
import { saveProblem } from "../src/problems/stored";

const folder = path.resolve(import.meta.dirname, "../../../data/problems/generated");
const config = loadConfig();
await connectDatabase(config.DATABASE_URL, config.DATABASE_CA_CERT);
const files = readdirSync(folder).filter((f) => f.endsWith(".json"));
for (const file of files) await saveProblem(JSON.parse(readFileSync(path.join(folder, file), "utf8")));
await closeDatabase();
console.log(`${files.length} problems loaded. Restart the server to show them.`);
