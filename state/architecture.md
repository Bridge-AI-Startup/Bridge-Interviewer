# Architecture

What is built today. The intended design is in [prompts/build.md](prompts/build.md).

## Layout

npm workspaces. TypeScript everywhere, run without a compile step.

| Path | Purpose |
|---|---|
| `packages/shared` | Interview mode definitions, Zod request schemas, shared types. Imported as TypeScript source |
| `apps/server` | Express 4 API on tsx, Postgres through `pg` (`db/pool.ts`, and `db/store.ts`, a small table layer that turns filter and update objects into one SQL statement each), Supabase token checks, E2B |
| `apps/web` | React 18 and Vite 8, Tailwind 4, React Router 7, Google sign-up through Supabase (below). `/` is the landing page (`src/pages/landing`: its own CSS in a style tag, WebGL backdrops, Start buttons that go to `/signup`), `/signup` and `/login` are the Google button, `/auth/callback` is where Google returns, `/setup` is account setup, `/home` is home (`/practice` still sends people there), plus `/history`, `/plan`, `/about`, `/privacy`, `/terms`. All of these share the landing page's look through `src/styles.css` and `components/ui`. The interview page is lazy-loaded |
| `e2e` | Playwright browser test of the full flow |

## Interview modes

Defined in `packages/shared/src/modes/`. Each mode lists its phases, rubric,
evidence types, options and prompt pieces. Only `coding` is `live`; the server
refuses to create a session for a `planned` mode (422 `mode_not_available`),
and the web app does not show those. `checkSessionOptions` checks
mode-specific options on both sides.

## Sign-in

Everyone has an account; there are no guests (changed 2026-12-28). The web
app signs people in with Google through Supabase (`lib/supabase.ts`,
`lib/auth.tsx`): the landing page's Start buttons go to `/signup`, Google
returns to `/auth/callback`, a first-time user answers four questions on
`/setup` (saved in `profiles`), then lands in the app. The pages behind
sign-in wait for both the user and the profile.

The browser sends Supabase's access token as `Authorization: Bearer`. The
server checks it against the project's public signing keys
(`auth/supabase.ts`), which needs only `SUPABASE_URL` and no secret, and
refuses a token for an anonymous visitor. `requireUser` puts `{ uid, email }`
on the request.

There is no local stand-in for sign-in: development uses the team's Supabase
project, so `SUPABASE_URL` goes in `apps/server/.env` and the project's two
public values in `apps/web/.env.development.local`, and
`http://localhost:5173/**` must be in Supabase's allowed redirect addresses.
The sign-up page also has an email and password form for a test user, which
the browser tests use (`E2E_EMAIL`, `E2E_PASSWORD`; `e2e/helpers.ts`).

## API

All errors are `{ error: { code, message } }`, and messages are safe to show.

| Route | Sign-in | Notes |
|---|---|---|
| `GET /api/health` | No | 503 when the database is down |
| `GET/PUT /api/profile` | Yes | The account setup answers. `GET` is null until setup is done |
| `GET /api/plan` | Yes | Free or Unlimited, and what is left of the free spoken interviews |
| `POST /api/billing/checkout`, `/portal` | Yes | Stripe's payment page and its manage-subscription page |
| `POST /api/billing/webhook` | Stripe's signature | Subscription changes and refunds |
| `GET /api/settings` | Yes | Interview length and whether voice is set up |
| `GET /api/problems` | Yes | Every problem: id, title, difficulty, topics, kind, company styles (worked out in `problems/companies.ts`), languages, follow-up titles. No statements, tests or hints |
| `GET /api/sessions` | Yes | Your 50 newest |
| `POST /api/sessions` | Yes | `{ mode, difficulty, language? }`. Unknown fields are rejected |
| `GET /api/sessions/:id` | Yes | 404 for someone else's session, same as a missing one |
| `POST /api/sessions/:id/start` | Yes | Picks a problem, starts the clock. Idempotent |
| `POST /api/sessions/:id/code` | Yes | Saves code; logs a snapshot when it changed |
| `POST /api/sessions/:id/runs` | Yes | `{ code, kind: examples or hidden }`, or `{ code, kind: custom, input: [text per parameter] }`. One run at a time |
| `GET/POST /api/sessions/:id/transcript` | Yes | Voice lines from the browser, batched. Agent notes are dropped |
| `POST /api/sessions/:id/messages` | Yes | Text mode: saves the message, returns the interviewer's reply |
| `POST /api/sessions/:id/voice/token` | Yes | `{ resume }`. Token, prompt, first message. 12 per interview (`MAX_VOICE_TOKENS`) |
| `POST /api/sessions/:id/channel/text` | Yes | Switch a voice interview to text |
| `POST /api/sessions/:id/end` | Yes | Final run on the latest code, frees the sandbox |
| `GET /api/sessions/:id/live` | Yes | Phase, clock, hints, pending move. Polled every 4 s; runs the director |
| `POST /api/sessions/:id/moves/:moveId/ack` | Yes | `{ delivered }`. Voice: applies the move once |
| `POST /api/sessions/:id/hints` | Yes | Next of three hint levels. Text mode also returns the reply |
| `DELETE /api/sessions/:id` | Yes | Deletes the interview, its events and files. Not while live |
| `POST /api/sessions/:id/recording/start`, `/chunks/:index`, `/finish` | Yes | Needs consent from the start screen. Raw chunks, 25 MB each |
| `GET /api/sessions/:id/recording/link` | Yes | Signed link, 1 hour (S3: presigned URL) |
| `GET /api/media/:id?exp&sig` | Signed | Streams with HTTP ranges |
| `POST /api/sessions/:id/report/retry` | Yes | Only when the report failed |
| `GET /api/sessions/:id/events` | Yes | The evidence log |

Session routes also end an interview whose deadline has passed.

## Running code

- 11 original problems in `apps/server/src/problems/` (the collected ones are under "Imported problems" below): statement, examples,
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
- A custom run is one test the candidate writes, compared with our reference solution. `readCustomInput` holds it to the limits in the part's `accepts` (`problems/accepts.ts`, required for every part) before a run is counted. It never marks a part passed.
- Example runs show inputs, outputs and prints. Hidden runs show only
  pass or fail per case. Ending runs everything ("final"); the report takes
  correctness from that run.
- `npm run smoke:e2b -w apps/server` checks real sandboxes.

## Talking with the interviewer

- Voice: a private ElevenLabs agent (`npm run setup:voice -w apps/server`
  creates it, with auth on and prompt and first-message overrides). The
  server mints a token per connection only for the owner of a live voice
  interview. The prompt comes from
  `interviewer/prompts.ts` and holds the problem and private notes, never
  hint text or a solution. A resumed connection gets the last 30 lines.
- `useInterviewVoice` (web): connect, reconnect with backoff (5 tries),
  transcript batched to the server every 3 s, code sent as a silent
  contextual update 8 s after typing stops, test runs sent right away.
  Private notes go as user messages starting `[interviewer note]`; they are
  filtered from the transcript on both sides.
- Text mode: used when voice isn't set up, or chosen, or switched to. The
  server answers with the LLM using the same prompt, with the code and last
  run wrapped in `<candidate_code>` and `<latest_test_run>` as data.
- `llm/`: one small interface, `chat` and `json`. Anthropic when
  `ANTHROPIC_API_KEY` is set (Sonnet 5.5 for the conversation and director,
  Opus 5.5 for the report, server-side refusal fallback on), else OpenAI,
  else scripted replies.

## Interviewer behavior

`services/live.ts` `tick` runs on each `/live` poll and owns the clock:
- 10 minutes left: a "time" move. 3 minutes left: phase jumps to wrap-up and
  an urgent move tells the interviewer to close.
- Otherwise, at most every 45 s and only after something happened (a test
  run, three candidate lines, 3 minutes of silence, or a phase over its
  target), the director decides: none, say, advance-phase or offer-hint
  (`interviewer/director.ts`, structured output). Without an LLM, a scripted
  rule moves on from overlong phases and checks in after silence.
- One pending move at a time, stale after 3 minutes. Voice: the browser
  passes it to the agent at a quiet moment as an `[interviewer note]` and
  acks it. Text: the server has the interviewer say it right away. Phase
  changes and hints apply only once delivered.
- The director can't move to the final phase with more than 6 minutes left.
- A sweeper ends overdue interviews every 30 s.
- `npm run simulate -w apps/server` plays strong, stuck and silent
  candidates; transcripts are in `apps/server/simulations/`.

## Two voice designs under test (added 2026-12-18)

The start screen offers two designs for a voice interview, stored as
`session.engine`. Both read one record on the server and have no director.
The original design (agent plus director, described above) still runs for
text mode and for a voice interview started without an engine.

Shared by both:
- The browser saves code 0.5 s after each pause in typing (`useCodeSync`), so
  `session.latestCode` is current. The evidence log gets a copy at most every
  5 s (`SNAPSHOT_GAP_MS`), plus one on each run and at the end.
- `interviewer/record.ts` builds the record as text (`workText`: time, last
  edit, latest run, hints, code with line numbers) and the instructions
  (`interviewerBrief`), which are written around purpose and have no phases.
- `nudgeByRules` in `services/live.ts` replaces the director: a nudge after
  a failed run (at most one a minute), after hidden tests pass, and after two
  idle minutes, plus the clock warnings. Nudges travel as pending moves, and
  the browser passes them into the call.
- The browser tells apart "started speaking" from the call's `vad_score`
  events and saves the code at that moment.

`agent` ("Agent-led"; hidden since 2026-12-26, the start screen always uses Server-led, and since 2026-12-28 the server refuses it and the original design unless `VOICE_TRYOUT_DESIGNS=true`): the ElevenLabs agent thinks, on a model ElevenLabs hosts
(`claude-sonnet-5-5`, set by `setup-voice.ts`). The browser sends it the
changed lines 0.6 s after each typing pause and when the candidate starts to
speak (`lib/codeChange.ts`), and a full copy every 12 notes. The agent's
`look_at_work` client tool returns the record (`GET /api/sessions/:id/work`).
It has `skip_turn`, so it can stay quiet after a nudge.

`server` ("Server-led" on the start screen): ElevenLabs only listens and speaks. Its agent uses a custom
model address, so for every reply it calls `POST /chat/completions` on a
second port (`VOICE_LLM_PORT`, default 4010; `services/voiceLlm.ts`). The
server finds the interview from a signed reference, reads the record fresh,
streams the reply from the conversation model, and logs how long the first
words took. Needs `VOICE_LLM_SECRET`, `ELEVENLABS_SERVER_AGENT_ID` and, in
development, a public tunnel to that port.

## Multi-part problems (added 2026-12-20)

A problem is part 1 plus prepared follow-up parts (`problems/followups.ts`,
`FOLLOW_UPS` by problem id; `getPart`, `partCount`). Each part has its own
statement, function name, examples, hidden tests, hints and reference. Every
candidate gets the same parts in order; nothing is generated live.

- The session holds `partIndex` and `parts[]` (`startedAt`, `passedAt`,
  `announced`, `hintsUsed`, `run`). Tests run against the current part
  (`services/runs.ts`); `notePartRun` marks a part passed on its first full
  hidden pass. The browser and the interviewer only ever see parts reached.
- `advancePart` in `services/parts.ts` is the one place a part changes. It
  refuses unless the current part has passed, a next part exists and at
  least 5 minutes are left; it resets hints, clears the latest run and logs
  a `part-change` event. The server never edits the candidate's code.
- The interviewer triggers it by voice, with no button. Agent-led: the
  `next_part` client tool calls `POST /api/sessions/:id/next-part` and gets
  the new part back. Server-led: the model replies `[[next_part]]`;
  `voiceLlm.ts` strips it (`untilMarker`), advances, and writes a second
  reply introducing the part. A request ElevenLabs has dropped never
  advances.
- The browser sees `live.partIndex` grow, refetches the session, appends the
  new part's starter function below the code, shows a banner, opens the new
  part's tab and relabels the run buttons (`Room.tsx`, `ProblemPanel.tsx`).
- The hidden-pass nudge fires once per part and tells the interviewer to
  move on (or wrap up on the last part). Follow-ups the interviewer invents
  are talk-only and never judged against the code.
- Report: the prompt lists every part reached; correctness is 5 once part 1
  passed and a later part was reached, with the summary saying how far.
- **Sections (added 2026-12-26).** Each entry in `parts[]` has `sections: { testing, complexity }`: `open`, `partial`, `covered` or `incomplete`. `advancePart` refuses until both are covered or incomplete (Agent-led is exempt: it can't report them). The model starts a reply with `[[partial:testing]]`, `[[covered:testing]]` or `[[incomplete:testing]]`, with `:1` added for an earlier part; `SECTION_RULES` in `interviewer/record.ts` tells it when. `markSections` in `services/parts.ts` applies them for voice and text: one section closes per reply, only on something the candidate said, and `incomplete` only right after the question "Do you want to leave testing incomplete and move on?". A reply that asks a question never changes the part. There is no limit on questions. Each change is a `section` event; nothing is shown during the interview.
- Text chat uses the same parts. `interviewerTurn` in `services/conversation.ts` is every interviewer turn. The model writes `[[next_part]]` or `[[end_interview]]` and the server decides. Without a model, each message after the tests pass finishes one section, so the interview still moves on.
- Text chat ends early only after the last part, in the last 3 minutes, or when the candidate's message could be asking to stop (`ASKS_TO_STOP`). The goodbye stays on screen about 4 seconds before the feedback opens. Spoken interviews can't end themselves yet.

## Recording and report

- **Recording is archived (2026-12-26):** off unless `RECORDING_ENABLED=true`.
  With it off, the start screen doesn't offer it and the server never saves
  consent, so the recording routes answer 403. The 30-day cleanup and deletion
  still run. To bring it back: set `RECORDING_ENABLED=true` (plus the S3 values
  in production), restore the recording text on the Privacy and History pages
  from git, and decide how to capture the interviewer's voice, which the
  recording never did.
- **Replay** (`components/interview/Replay.tsx`): a read-only editor and time
  slider on the finished page, showing the latest `code-snapshot` at or before
  the chosen time. Quotes and timeline rows move it. No extra data is saved.
- The report's evidence includes the code before each of the last 10 test runs,
  before each phase or part change, and at the end. The candidate's final board
  notes are given as context and can't be cited.
- When recording is on, it is optional and asked at the start. The browser records the
  screen (this tab offered first) and mic with MediaRecorder, uploading a
  chunk every 10 s. Stopping the share stops only the recording. When it
  finishes (or the interview ends), the server joins the chunks, remuxes
  them with ffmpeg for seeking (`recording/remux.ts`) and stores one file in
  `storage/` locally or S3. `offsetMs` maps evidence time to video time.
- After an interview ends, `ctx.afterEnd` finishes the recording and writes
  the report (`services/report.ts`). The evidence log is numbered E1, E2…;
  the model scores each rubric item 1 to 5 with exact quotes. The server
  keeps a citation only if the event exists, is the candidate's (never an
  interviewer line) and contains the quote; a score with none becomes "Not
  enough evidence". Understanding, approach and communication take only the
  candidate's words as proof, and get no score under 10 words said. The
  model's "not enough evidence" becomes a 1 ("not shown") when the candidate
  had the chance: they agreed to leave that section unfinished, or (for the
  three word areas) the interview ran to its end. A technical ending never
  does. Correctness comes from the final test run. Without an
  LLM the report holds the test results only.
- When more than one part was reached, the report also holds `parts`: a summary and scores for each part, written in the same model call. Each part's correctness comes from its own tests, so an unfinished part can score 1 there while the combined score stays 5. The page has Combined, Part 1 and Part 2 tabs.
- The report page: scores with clickable moments that seek the video and
  highlight the timeline, three things to practice, retry, delete.
- Sweepers: recordings deleted after `RECORDING_RETENTION_DAYS` (the report
  stays); reports stuck generating for 10 minutes are marked failed.

## Data

Postgres, on Supabase when deployed and a local database named `interviewer`
in development. Tables come from `supabase/migrations`
(`npm run db:migrate` applies them locally). Only the server reads and writes
them: row level security is on with no policies, so the browser's Supabase key
reaches sign-in and nothing else. Every query filters on the user's id. The
files in `models/` keep their old names and describe each table to
`db/store.ts`.

- `interviews` (`models/interviewSession.ts`): options, status, problem,
  phase, clock, latest code and run, director state, recording and report
  state. Plain columns for what is searched and counted, JSON for the rest.
- `interview_events` (`models/interviewEvent.ts`): the evidence log. `t` is
  milliseconds from the start; types are transcript, code-snapshot, test-run,
  hint, phase-change, note.
- `profiles`: name, goal, timeline and language from account setup.
- `usage`: interviews started per person per UTC day.
- `billing`: the Stripe customer and subscription, the free spoken count, and
  `comped`.
- `problems` and `problem_tests`: the collected problems and their hidden
  tests.

## Running and testing

- `npm run dev` starts the server (:4000) and web app (:5173). Vite forwards
  `/api` to the server. Needs Postgres running locally (`npm run db:migrate`
  once) and the Supabase values above for sign-in.
- `npm run check` runs lint, type checks, the notes and unit tests, and the
  build. CI runs the same steps on every PR, with Postgres 17 as a service.
- `npm run test:e2e` runs the browser tests and starts whatever is not
  running. They sign in as the test user, so they need `E2E_EMAIL` and
  `E2E_PASSWORD`.
- Server tests make a throwaway database on local Postgres
  (`DATABASE_URL_TEST`, default the local `postgres`) and use a fake token
  checker, so they need no Supabase.

## Deployed (2026-12-29)

Server: Render service `interviewer-api` from `main`
(https://interviewer-api-m3eh.onrender.com), settings as in `render.yaml`.
Render opens one port, so Server-led voice replies are also served on the main
port under `/voice-llm`: set `VOICE_LLM_PUBLIC_URL` to that address when
running `setup:voice`. Web app: Vercel project `bridge-interviewer` from `apps/web`, at https://www.bridge-jobs.com; `vercel.json` sends
`/api` to the Render service and every other path to the app, so the browser
sees one address. Data and sign-in: the Supabase project "Bridge Interview";
its tables come from `supabase/migrations`. The build leaves out
`apps/web/public/animatic/`.

## Configuration

In development the server needs only `SUPABASE_URL` in `apps/server/.env`;
the database defaults to local Postgres. Production settings are listed in
`apps/server/.env.example` and `apps/web/.env.example`.
`apps/web/.env.development` is committed on purpose and holds no values: the
two Supabase ones go in the git-ignored `.env.development.local`.

## The board (added 2026-12-22)

A panel beside the code in the two spoken designs (not in text chat). The interviewer writes examples on it instead of reading symbols aloud; the candidate keeps notes under it. Nothing on it is run or tested, and the interviewer never edits the candidate's code.

- Stored on the session as `board`: `shown` (the interviewer's latest text; each write replaces the last), `shownAt`, `version` (grows by one per write) and `notes` (the candidate's). Limits and `tidyBoard` are in `packages/shared/src/board.ts`; the logic is in `apps/server/src/services/board.ts`.
- Agent-led: client tool `show_on_board({text})` → browser → `POST /api/sessions/:id/board`.
- Server-led: the model starts its reply with `[[board]]…[[/board]]`. `untilMarker` in `services/voiceLlm.ts` keeps that text out of the speech and saves it, but only while ElevenLabs is still waiting for that reply.
- The browser learns of a write from `live.board` (the 2-second poll); `Room.tsx` shows `Board.tsx` next to the test results and highlights it for a few seconds.
- Candidate notes: `POST /api/sessions/:id/board/notes`, saved shortly after each pause in typing.
- The interviewer sees both halves in `<board>` at the end of the record (`workText`), so through `look_at_work` in Agent-led and on every reply in Server-led.
- Each interviewer write is a `board` event: shown in the feedback timeline and given to the report as context that can't be cited.

## Hints in spoken interviews (changed 2026-12-22)

The two spoken designs have no hint button, no `request_hint` tool and no hint count. `interviewerBrief` in `interviewer/record.ts` lists the current part's three prepared hints in the private notes, smallest first, and tells the interviewer to help by its own judgement. No `hint` events are logged for spoken interviews; the report prompt says to read the help from the interviewer's lines. Text chat is unchanged: it keeps its Hint button, `POST /api/sessions/:id/hints` and the count.

## Typing and replies, room layout (changed 2026-12-22)

- `useCodeSync` saves code every 0.4 s while it is changing, not only at a pause. Server-led: `onceTypingPauses` in `services/voiceLlm.ts` holds a reply until no save has arrived for 0.9 s, at most 2 s (`ctx.typingWaitMs`, 0 in tests), so a reply is not written from a half-typed line.
- The feedback prompt includes `endLine(session)`: how the interview ended and how long it lasted.
- Voice room: the call joins by itself when the room opens (`VoicePanel` in `Live.tsx`, shown in the top bar through `Room`'s `interviewerInHeader`). In the spoken designs the board sits under the problem on the left and test results are a one-line bar under the code that opens when a run fails.

## Limits on use (added 2026-12-26)

`services/usage.ts` holds them. Starting an interview takes one of the person's `INTERVIEWS_PER_DAY` (3; 1000 in development) from a counter per person per UTC day (`models/usage.ts`, the `usage` table, deleted after a week). Creating an interview only checks the counter, so the message appears before the start screen. Deleting an interview gives nothing back. Each text message, hint in text chat and Server-led reply raises `replyCount` on the session, up to `MAX_REPLIES_PER_INTERVIEW` (300). After that, text chat returns 429 and a call says one fixed line; neither calls the model. `MAX_VOICE_TOKENS` is 12.

**Plans and the subscription (added 2026-12-30).** `services/plan.ts` limits spoken interviews for free accounts: the first `FREE_SPOKEN_INTERVIEWS` (3; 1000 in development) at any pace, then one per 7 days from the last. The count lives in the `billing` table, taken in one statement at the start of a spoken interview and given back if the start fails. A Stripe subscription whose status is active, trialing or past_due lifts it; the daily limit above still applies. `billing/stripe.ts` is the only code that talks to Stripe (plain requests, no SDK), behind `ctx.billing`, which is null without the three `STRIPE_` values. `POST /api/billing/webhook` is mounted before the JSON parser, checks Stripe's signature on the raw body, and reads the subscription from Stripe again before saving its status. `GET /api/plan` feeds the `/plan` page and the screen before an interview. A payment refunded in full (`charge.refunded`) cancels that customer's subscription at once. An account with `billing.comped` set (by hand, in the database) is Unlimited without a subscription; Stripe's webhook never changes it.

## Imported problems (added 2026-12-28)

- `Problem` and `ProblemTests` (`models/problem.ts`) hold them. `loadProblems` (`problems/stored.ts`) adds them to `PROBLEMS` once, at server start, so restart after an import. Hidden tests are read only when code runs.
- `scripts/import-problems.ts` fills gaps with OpenAI and checks everything in E2B. Results are committed in `data/problems/generated` and reused; failures go to the git-ignored `failed-<kind>.json`. `load:problems` copies them into a database for free.
- Kinds: algorithm, ml, sql, lesson. A part's `driver` says how to call the code (trees, lists, classes); helpers are in `runner/prelude.ts`. ml and sql run in the E2B image `interviewer-heavy` (`build:sandbox`). ml and lessons are Python only. SQL and lessons have no follow-up, and they and ml have no custom tests.
- A custom test on an imported problem runs the input rules and our solution in a separate sandbox, `<session>-answer`, released straight after.
- Java and C++ (`runner/compiled/`): `run.sh` compiles, a failed compile becomes the load error, and a harness reads the types off the candidate's function (reflection in Java, templates in C++) to turn JSON inputs into them. A test that runs out of time or crashes ends the run; later tests are marked not run. On E2B they use the image `interviewer-compiled`. TypeScript has its types blanked out on the server (`ts-blank-space`) and runs as JavaScript.
- `compare` also has `approx` (decimals; a part's `places` says how many it is rounded to, and then one unit in the last place is allowed) and `checker` (several right answers; our own JavaScript, run in `node:vm`).
