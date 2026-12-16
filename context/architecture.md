# Architecture

What is built today. The intended design is in [prompts/build.md](prompts/build.md).

## Layout

npm workspaces. TypeScript everywhere, run without a compile step.

| Path | Purpose |
|---|---|
| `packages/shared` | Interview mode definitions, Zod request schemas, shared types. Imported as TypeScript source |
| `apps/server` | Express 4 API on tsx, Mongoose, Firebase token checks |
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
| `GET /api/sessions` | Yes | Your 50 newest |
| `POST /api/sessions` | Yes | `{ mode, difficulty, language? }`. Unknown fields are rejected |
| `GET /api/sessions/:id` | Yes | 404 for someone else's session, same as a missing one |

## Data

MongoDB `interviewer` database. `InterviewSession`: `userId` (Firebase uid),
`mode`, `difficulty`, `language`, `status` (`created` until milestone 2),
timestamps. Every query filters on `userId`.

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
