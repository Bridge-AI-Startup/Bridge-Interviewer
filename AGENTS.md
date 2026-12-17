# AI practice interviewer

A consumer web app where people practice technical interviews with an AI
interviewer that talks with them, sees their work, and gives feedback. Coding
interviews come first. Behavioral and system design come later.

## Before you start

1. Read `.ctx/README.md` and follow it. If `.ctx/` is missing, run
   `scripts/ctx.sh --start` once to create it.
2. To build a milestone, follow `.ctx/state/prompts/build.md`.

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
  go. Tools without hooks: run `scripts/ctx.sh` before and after working.

## Commands

Needs Node 22.12+ and MongoDB running locally. Run `npm install` once.

- `npm run dev`: sign-in emulator, server and web app at http://localhost:5173
- `npm run check`: lint, type checks, tests and build. Run before every push
- `npm run test:e2e`: browser test of the full flow
