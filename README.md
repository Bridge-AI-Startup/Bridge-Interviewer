# Bridge

Practice technical interviews with an AI interviewer that talks with you,
watches your code as you write it, and tells you afterwards what to work on.

Live at [www.bridge-jobs.com](https://www.bridge-jobs.com).

## What it does

- Runs a 40-minute coding interview by voice or text, in Python or JavaScript.
- Gives hints when you are stuck and asks follow-up questions like a real interviewer.
- Runs your code against hidden tests in a sandbox.
- Ends with a report: a score for each area, each point tied to a moment in the interview, and a replay.

Coding interviews are live. Behavioral and system design come later.

## Layout

| Path | What is in it |
|---|---|
| `apps/web` | The web app: React, Vite, Tailwind |
| `apps/server` | The API: Express on Node, Postgres |
| `packages/shared` | Interview modes, request schemas and types used by both |
| `supabase` | Database migrations |
| `e2e` | Playwright test of the full flow |
| `scripts` | Project scripts, including the shared-notes sync |

Sign-in and data are on Supabase. Voice is ElevenLabs, code runs in E2B, and
payments go through Stripe. The web app deploys to Vercel and the API to
Render, both from `main`.

## Running it

Needs Node 22.12 or newer and Postgres running locally.

```bash
npm install
npm run db:migrate
npm run dev
```

The app is then at http://localhost:5173.

Sign-in needs the Supabase project's values in
`apps/web/.env.development.local` and `apps/server/.env`. Each folder has a
`.env.example` listing what to set. Never commit env files.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Server and web app together |
| `npm run check` | Lint, type checks, tests and build. Run before every push |
| `npm run test:e2e` | Browser test of the full flow |

## Branches

- `main`: the code. What is on it is what is live.
- `ctx`: shared project notes, synced into `.ctx/` by `scripts/ctx.sh`.
- `board`: the task board page, served by GitHub Pages.

## Working with AI tools

Start with `AGENTS.md`. It has the project rules and points to the shared
notes.
