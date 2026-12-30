/**
 * Makes the local database and brings its tables up to date from supabase/migrations.
 * For a local Postgres only: the hosted Supabase project gets the same files with `supabase db push`.
 *   npm run db:migrate -w @interviewer/server
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { loadConfig } from "../src/config";

const url = new URL(process.argv[2] ?? loadConfig().DATABASE_URL);
if (!["127.0.0.1", "localhost", ""].includes(url.hostname)) {
  throw new Error("This only sets up a local database. For Supabase, run `supabase db push`.");
}
const name = url.pathname.slice(1);
if (!/^[a-z0-9_]+$/.test(name)) throw new Error(`Unexpected database name "${name}"`);

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
const admin = new pg.Client({ connectionString: adminUrl.toString() });
await admin.connect();
if (!(await admin.query("select 1 from pg_database where datname = $1", [name])).rowCount) {
  await admin.query(`create database ${name}`);
  console.log(`Made the database "${name}".`);
}
await admin.end();

const db = new pg.Client({ connectionString: url.toString() });
await db.connect();
await db.query("create table if not exists local_migrations (name text primary key, applied_at timestamptz not null default now())");
const done = new Set((await db.query("select name from local_migrations")).rows.map((r) => r.name as string));
const folder = path.resolve(import.meta.dirname, "../../../supabase/migrations");
for (const file of readdirSync(folder).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(file)) continue;
  await db.query("begin");
  await db.query(readFileSync(path.join(folder, file), "utf8"));
  await db.query("insert into local_migrations (name) values ($1)", [file]);
  await db.query("commit");
  console.log(`Applied ${file}`);
}
await db.end();
console.log("The local database is up to date.");
