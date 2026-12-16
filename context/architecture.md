# Architecture

What is built today. The intended design is in [prompts/build.md](prompts/build.md).

## Layout

npm workspaces. TypeScript everywhere, run without a compile step.

| Path | Purpose |
|---|---|
| `packages/shared` | Interview mode definitions, Zod request schemas, shared types. Imported as TypeScript source |
| `apps/server` | Express 4 API on tsx, Mongoose, Firebase token checks, E2B |
| `apps/web` | React 18 and Vite 8, Tailwind 4, React Router 7, Firebase sign-in |
| `e2e` | Playwright browser test of the full flow |

## Interview modes

Defined in `packages/shared/src/modes/`. Each mode lists its phases, rubric,
evidence types, options and prompt pieces. Only `coding` is `live`; the server
refuses to create a session for a `planned` mode (422 `mode_not_available`),
and the web app shows those as "Coming soon". `checkSessionOptions` checks
mode-specific options on both sides.

## Sign-in

The web app signs in with Firebase (Google or email and password) and sends the
ID token as `Authorization: Bearer`. The server verifies it with
`firebase-admin`, which needs only the project ID. `requireUser` puts
`{ uid, email }` on the request.

Locally, both sides use the Firebase sign-in emulator with the fake project
`demo-interviewer`, so no Firebase account is needed. The server refuses to
start in production if the emulator setting is present.

## API

All errors are `{ error: { code, message } }`, and messages are safe to show.

| Route | Sign-in | Notes |
|---|---|---|
| `GET /api/health` | No | 503 when MongoDB is down |
| `GET /api/usage` | Yes | Interviews used and the cap |
| `GET /api/sessions` | Yes | Your 50 newest |
| `POST /api/sessions` | Yes | `{ mode, difficulty, language? }`. Unknown fields are rejected |
| `GET /api/sessions/:id` | Yes | 404 for someone else's session, same as a missing one |
| `POST /api/sessions/:id/start` | Yes | Reserves a use, picks a problem, starts the clock. Idempotent |
| `POST /api/sessions/:id/code` | Yes | Saves code; logs a snapshot when it changed |
| `POST /api/sessions/:id/runs` | Yes | `{ code, kind: examples or hidden }`. One run at a time |
| `POST /api/sessions/:id/end` | Yes | Final run on the latest code, frees the sandbox |
| `GET /api/sessions/:id/events` | Yes | The evidence log |

Session routes also end an interview whose deadline has passed.

## Running code

- 10 original problems in `apps/server/src/problems/`: statement, examples,
  hidden tests, hints, expected approach, mistakes and reference solutions.
  Expected outputs come from a trusted `solve` function. Only the statement,
  examples and starter code reach the browser.
- `runner/harness.ts` holds a Python and a Node script that call the person's
  function once per case with a 2 second limit, capture prints and write one
  result line with a random marker. Comparison happens on the server
  (`runner/compare.ts`: exact, unordered, unordered groups), so expected
  answers never enter the sandbox.
- `E2BRunner`: one sandbox per interview, no internet, created on the first
  run and killed at the end. `LocalRunner` runs on the host with no
  isolation; it is for tests and development only and refused in production.
- Example runs show inputs, outputs and prints. Hidden runs show only
  pass or fail per case. Ending runs everything ("final"); the report takes
  correctness from that run.
- `npm run smoke:e2b -w apps/server` checks real sandboxes.

## Free beta cap

`services/usage.ts` reserves a use when an interview starts, with a
conditional upsert that cannot go over the cap even with parallel requests,
and the same for a site-wide daily limit. An interview that ends within two
minutes, before the person said three things, gets its use back.

## Data

MongoDB `interviewer` database. Every query filters on `userId`.

- `InterviewSession`: options, status, problem, phase, clock, latest code and
  run, director state, recording and report state, quota.
- `InterviewEvent`: the evidence log. `t` is milliseconds from the start;
  types are transcript, code-snapshot, test-run, hint, phase-change, note.
- `UserUsage`, `DailyUsage`: counters for the cap.

## Running and testing

- `npm run dev` starts the sign-in emulator (:9099), server (:4000) and web
  app (:5173). Vite forwards `/api` to the server. Needs local MongoDB.
- `npm run check` runs the context check, lint, type checks, unit tests and
  build. CI runs the same steps on every PR, with MongoDB as a service.
- `npm run test:e2e` runs the browser test and starts whatever is not running.
- Server tests use a throwaway database on local MongoDB and a fake token
  checker, so they need no Firebase.

## Configuration

The server needs no `.env` in development. Production settings are listed in
`apps/server/.env.example` and `apps/web/.env.example`.
`apps/web/.env.development` is committed on purpose: it holds only demo values
for the emulator.
