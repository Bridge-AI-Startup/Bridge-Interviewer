# Decisions in force

Every session loads this list. Check new ideas and changes against it. If one conflicts, stop and tell the user before building.
Small, replaced and rejected decisions are not here either, so also search the notes for the topic, as `AGENTS.md` says.
Reasons and rejected options are not here. When a line affects your work, look up its date in the feed named at the end, or open the file named there.

- **Only big decisions:** add a line only if it would change what someone builds. The rest stay in the feed.
- **Replaced ones come off:** swap the old line for the new one in the same turn you log the decision. The feed keeps the history.
- **At most 50 lines:** past that, keep only project-wide rules here and move the rest to `areas/<area>.md` beside this file, with a line here pointing to each.

## Whole project

- Goal: help someone get better at technical interviews by doing a realistic one on demand, then showing what to work on. Anything that doesn't serve that can go. (saaz 2026-12-18)
- It is for candidates. The hiring product and its pitch are dropped. (saaz 2026-12-20)
- The landing page may show features that are not built yet; it sets what the product should become, and we then build them. (saaz 2026-12-28)
- The accent is acid lime `#dff23c`, used only as a fill with ink `#21201c` text on it. Indigo is dropped. (saaz 2026-12-28)
- Practice, not proctoring: never accuse, and help when someone is stuck. (state/product.md)
- Coding interviews ship first. Behavioral and system design stay "planned": the app doesn't show them and the server refuses to start them. `packages/shared/src/modes` (2026-12-16-coding-first.md)
- Languages: Python, Java, C++, JavaScript and TypeScript. Java and C++ have no driver code per problem: their runners read the types off the candidate's function, and typed starters are generated from the tests (`problems/typed.ts`, `npm run add:typed`). A problem they can't be generated for stays without them. Built locally, not live yet. (saaz 2027-01-01)
- Sign-up is required before the app: landing Start buttons go to Google sign-up, then account setup, then the app. Sign-in and all data are on Supabase (Postgres). The server still checks tokens and ownership. (saaz 2026-12-28)
- The site is live at www.bridge-jobs.com: the web app on Vercel, which redeploys on every push to `main` and sends `/api` to our server on Render. So there is no `VITE_API_URL` and no cross-site setup. `apps/web/vercel.json` (saaz 2026-12-29)
- Each person can start 3 interviews per UTC day (`INTERVIEWS_PER_DAY`). There is deliberately no limit across everyone. One interview gets at most 300 interviewer replies and 12 voice connections. `apps/server/src/services/usage.ts` (aditya 2026-12-26)
- Paid version: a $19 a month Stripe subscription with unlimited spoken interviews, to see whether people will pay, not for profit. No packs. Free accounts get their first 3 spoken interviews at any pace, then 1 a week; text is open. The daily limit above still applies to everyone. Live, on Saaz's existing Stripe account. `apps/server/src/services/plan.ts`, `billing/stripe.ts` (saaz 2026-12-30)
- Refunds: full refund within 7 days of the first payment, asked for by email; later months are not refunded. Founders and chosen accounts get Unlimited free through `billing.comped`, set by hand. (saaz 2026-12-30)
- Local development and tests use local Postgres and the team's Supabase project for sign-in, never a sign-in bypass. (2026-12-16-sign-in-emulator.md, saaz 2026-12-28)
- Stay on React 18, React Router 7 and TypeScript 6.0. (2026-12-16-dependency-versions.md)
- Every artifact or visualization made for this project is also saved in `.ctx/docs/` and listed in `.ctx/docs/index.md`, in the same turn, without being asked. (aditya 2026-12-26)
- A daily Claude run (7:43 AM Eastern) updates `state/tasks.md` and this list, and adds Aditya's missing finished work to `progress.md`, never Saaz's lines. Its report goes in `daily-report.md`. It never edits feeds or now pages. Sessions still update both as they work. (aditya 2026-12-26, 2026-12-30)
- `progress.md` logs what each person finished, one line each, written by that person's AI in the same turn. Every task in `state/tasks.md` names a goal. The board at https://bridge-ai-startup.github.io/Bridge-Interviewer/ reads both, so keep their formats. (saaz 2026-12-30)
- The now page has one section per thread of work; a chat rewrites only its own, and any chat deletes an ask once the other person answers it. `scripts/ctx.sh` warns when the page is too long or out of date. (saaz 2026-12-26)

## Interviewer and voice

- Server-led is the voice design: our server writes every reply and ElevenLabs only listens and speaks, with its backup model off. Candidates can only get Server-led: the server refuses the other designs unless `VOICE_TRYOUT_DESIGNS=true`. Agent-led stays in the code for our own tests and is not being deleted; don't build new things on it. `apps/server/src/services/voiceLlm.ts`, `services/interview.ts` (saaz 2026-12-24, aditya 2026-12-26, saaz 2026-12-28)
- Voice runs on our own private ElevenLabs agents. Live and local use separate ones; `npm run dev:voice -w @interviewer/server` makes and connects the local one (saaz 2026-12-29). Text chat is the fallback, and the LLM provider can be swapped. `apps/server/src/llm` (2026-12-16-voice-and-llm-providers.md)
- Spoken interviews have no hint button, tool or count. The interviewer has the prepared hints and decides when to help. Text chat keeps its button. (saaz 2026-12-22)
- The interviewer opens with the problem, not "tell me about yourself". (saaz 2026-12-20)
- The running transcript is hidden during a spoken interview, but still saved for the report. (saaz 2026-12-19)
- Room layout: the call joins by itself, the board sits under the problem, and test results are a one-line bar under the code. `apps/web/src/components/room` (saaz 2026-12-22)

## Problems and running code

- Imported problems use the collected NeetCode and LeetCode text as it is (Aditya's choice). They live in `data/problems/` in this public repo (Aditya's choice) and in the database, never in these notes. Saaz agreed to load them into the live site, and they are there; what the letters cover is still not written down. `apps/server/src/problems/stored.ts` (aditya 2026-12-28, saaz 2026-12-29)
- Every problem has prepared, harder follow-up parts, the same for everyone. Follow-ups the interviewer makes up are only talked through. `apps/server/src/problems` (saaz 2026-12-20)
- The interviewer moves to the next part itself, by voice, with no button. `apps/server/src/services/parts.ts` (saaz 2026-12-20)
- The next part opens only when testing and complexity are both covered, or left incomplete with the candidate's spoken yes. The checklist is never shown; the interviewer says when a section is finished. No limit on questions, because a part answer can still earn more. `apps/server/src/services/parts.ts` (aditya 2026-12-26)
- Candidates can run a custom test, and we show the right answer. Every problem part must define `accepts`, the checks on its inputs. `apps/server/src/problems/accepts.ts` (aditya 2026-12-26)
- In spoken interviews and text chat, the interviewer closes the interview itself: once testing and complexity are finished, the next part or a short goodbye that ends the interview and opens the report. The server allows it only after the last part, when time is nearly up, or when the candidate asks to stop. The End button and 40-minute limit stay. Text chat also has the prepared parts. Built for text chat; not yet for spoken interviews, which Saaz agreed to on 2026-12-30. `apps/server/src/services/conversation.ts` (aditya 2026-12-26)
- No warm-up: a first interview gets a problem of the chosen difficulty like any other. A start request may name a problem, which is then the one asked. `apps/server/src/problems/index.ts`, `packages/shared/src/session.ts` (saaz 2026-12-22)
- Code runs in an E2B sandbox and the server compares results. Expected answers never enter the sandbox. `apps/server/src/runner` (2026-12-16-code-runner.md)

## Report and landing page

- Screen recording is archived: off unless `RECORDING_ENABLED=true`, code and tests kept. The replay is a read-only editor built from the saved code copies. Logging every edit is deferred, not rejected. `apps/web/src/components/interview/Replay.tsx` (aditya 2026-12-26)
- Feedback cites real moments from the interview, or says there isn't enough evidence. `apps/server/src/services/report.ts` (state/architecture.md)
- Once part 1 passes and a later part is reached, an unfinished later part doesn't lower the combined correctness score. Each part also has its own feedback, scored on that part alone. (saaz 2026-12-20)
- The landing page is a page in the app at `/`, in the Framer site's look; the mode cards and your interviews are at `/home`. It replaces the Framer copy. The hero has no sound. `apps/web/src/pages/landing` (saaz 2026-12-22)
- App screens share the landing page's type, colours and components (`apps/web/src/styles.css`: `label`, `panel`, `chip`; `components/ui`) but not its staging: no fog, hero headlines or entrance motion. A plain bar and small titles. `apps/web/src/components/AppShell.tsx` (saaz 2026-12-23)
- Six screens: Landing, Home (`/home`; `/practice` redirects to it, saaz 2027-01-02), Problems (`/problems`), Room, Report, History. Home has three suggested problems shown by title with no reason, and recent interviews. Progress by area is on History, above the list (saaz 2027-01-01). Problems is only for browsing: bundles, filters and the list, no suggestions. No bundles by time: Core 75 (cut to its first 15 or 40) and eight by role; time left is Home's job (saaz 2027-01-02). Built; the Problems drawing in `docs/app-home-and-problems/` is older than the page (bundles are now a rail beside the list, 2027-01-01). Suggestion rules: `apps/web/src/lib/suggest.ts`. Not built: the next-interview card at the end of the report. (saaz 2026-12-24 and 2027-01-01, aditya 2026-12-31)
- Company names on problems say "in the style of", never "asked at", until we have real data. The Problems page's filter is named "Company", with a line inside it saying they are our match and not confirmed questions (saaz 2027-01-02). They are our own match by topic, from 31 companies in `apps/server/src/problems/companies.ts`. (saaz 2026-12-24, aditya 2026-12-31)
- By default the app picks the next interview and says why, following a track worked backwards from a goal the user sets; picking from the library is the second path. Keep it simple. The pick and its reason are built; goals and tracks are not. (saaz 2026-12-24)
- No price section and no "Free." on the landing page; the price is on `/plan`. Never promise free forever. (saaz 2026-12-22, 2026-12-30)
- The About page at `/about` replaces Bridge Notes (`/notes` redirects). The landing and About top bars have only About, Log in and the start button. `apps/web/src/pages/landing/About.tsx` (saaz 2026-12-30)
