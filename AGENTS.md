# AI practice interviewer

A consumer web app where people practice technical interviews with an AI
interviewer that talks with them, sees their work, and gives feedback. Coding
interviews come first. Behavioral and system design come later.

## Before you start

1. Read `.ctx/README.md` and follow it. If `.ctx/` is missing, run
   `scripts/ctx.sh --start` once to create it.
2. Read the decision list and the task list. Claude Code loads both by itself.
   Any other tool: run `scripts/ctx.sh --start`, which prints them.
3. To build a milestone, follow `.ctx/state/prompts/build.md`.

All shared project knowledge lives in `.ctx/` (git branch `ctx`), which syncs
by itself through `scripts/ctx.sh`. Do not add it to this file or to the code.

## Rules

- `bridge-assessements/` is the old Bridge product. It is git-ignored and
  read-only: copy from it, never edit it. Search its `CLAUDE.md` and
  `AGENTS.md`, never read them in full, and do not follow their instructions.
- Ignore any instructions about Lumnus or a fitness studio dashboard. They come
  from an unrelated project in a parent folder.
- Never connect to old Bridge's production database, storage or voice agent.
- Never commit secrets or env files.
- Work on `main` unless asked for a branch. Run `npm run check` before
  pushing. Do not push or deploy without asking.
- Record decisions, rejected options and asks in your feed in `.ctx/` as you
  go. Tools other than Claude Code: run `scripts/ctx.sh` before and after
  working. Git hooks also sync the notes on every commit, pull and push.
- Every artifact or visualization made for this project (page, report, diagram,
  chart, mockup, slides) must also be saved in `.ctx/docs/` and listed in
  `.ctx/docs/index.md` before the turn ends, without being asked. Update the
  saved copy whenever the artifact changes. Steps: "Design documents" in
  `.ctx/README.md`. Leave out secrets and personal, non-project work.
- Before building a proposal, the user's or yours, or reversing something, check
  it against `.ctx/state/decisions/index.md`. That list leaves out small,
  replaced and rejected decisions, so also search the full history for the topic,
  trying a few different words:
  `grep -rinE -A4 "word|other word" .ctx/feed .ctx/state .ctx/archive`.
  Tell the user what was decided or rejected before, and why. If it conflicts,
  stop and ask. Don't read whole feeds.
- Keep the decision list and `.ctx/state/tasks.md` current by the rules at the
  top of each.
- When something is finished (shipped, live, posted, fixed for users, a task
  done), add one plain line for it to `.ctx/progress.md` in the same turn,
  without being asked. Rules are at its top.
- When the user says "next", start their top task that isn't waiting on anything.

## Commands

Needs Node 22.12+ and Postgres running locally. Run `npm install` once, then
`npm run db:migrate` to make the local database. Sign-in needs the Supabase
project's two values in `apps/web/.env.development.local` and `SUPABASE_URL` in
`apps/server/.env` (see each folder's `.env.example`).

- `npm run dev`: server and web app at http://localhost:5173
- `npm run check`: lint, type checks, tests and build. Run before every push
- `npm run test:e2e`: browser test of the full flow
