# Tasks

Updated: 2026-12-28 (daily run), from `main` 1706c08 and `ctx` 0ab1285. Owners are suggestions until each person agrees.

Both people's sessions load this list. When the user says "next", take their top task that isn't waiting on anything.
- One owner per outcome. Open tasks must not change the same files. A change to a shared file (`packages/shared`, models, `config.ts`, `context.ts`, `errors.ts`, `problems/index.ts`) lands first, on its own.
- Update a task's line when it starts, gets blocked or changes owner. Delete it when it's done. If two lines disagree, keep the newer one.

## Aditya

- **Confirm the Amazon and Microsoft offers are his.** Ready; Saaz asked on 2026-12-27. The landing page and launch video say "Used to get offers from" both. Changes no files. Done when the answer is in Aditya's feed.
- **Let the interviewer end spoken interviews.** Waits on Saaz: whether Agent-led is removed first (same files). Changes: `apps/server/src/interviewer`, `voiceLlm.ts`, `live.ts`, the room page. Done when a finished spoken interview says goodbye and opens its report without a click, and the interviewer can't end one mid-problem.
- **Make the deploy settings cover Server-led voice.** Ready. Changes: `render.yaml`. It has neither `VOICE_LLM_SECRET` nor `ELEVENLABS_SERVER_AGENT_ID`, and voice replies listen on a second port, `VOICE_LLM_PORT`. Done when the settings list both values and say how ElevenLabs reaches that port.
- **Get voice calls working again on Aditya's ElevenLabs account.** Blocked on Aditya: since 11:55 PM on 2026-12-26 both agents refuse calls ("agent not available"). Check credits in the ElevenLabs dashboard; the last interview used 49,085. Then do one spoken Server-led interview through part 2. Done when it moves on at the right time and never answers twice.
- **Deploy to a public address.** Waits on the deploy settings and the landing page claims, and on Saaz finishing with `apps/web/public/animatic/` (generated voices and a track whose licence hasn't been checked), which must not deploy as it is. The landing page's accent switch must be out too. Before it goes live, Aditya sets monthly budgets or alerts at ElevenLabs, the AI provider and E2B: the app has no limit across everyone. Done when a spoken interview works from a public link.
- **Test the code replay and wider feedback evidence in a spoken interview.** Waits on voice calls working. All seven browser tests pass on 2026-12-26. Done when a spoken interview that reaches part 2 replays and gets part feedback.
- **Import the collected problems into the database.** In progress (Aditya). All 1,033 passed the checks and are pushed in `data/problems/`; Saaz's second check on 2026-12-28 (`check:problems`) found no errors and repaired 21 statements; all 999 follow-ups were then read against their solutions, none wrong, 5 texts fixed. Uncommitted. Left: try each kind in the browser, rerun the browser tests, loosen the machine learning comparison. Changes: `apps/server/src/problems`, `apps/server/src/runner`, `apps/server/scripts/import-problems.ts`. Putting them on a public site waits on Saaz and on what the permission letters cover. Done when every problem that passes the checks runs a full interview, and failures are listed.
- **Share the daily run's instructions and clear the old `aditheawesome` pages.** Ready. Saaz asked for both on 2026-12-26. Changes: `.ctx/state/prompts/`, `.ctx/feed/aditheawesome.md`, `.ctx/now/aditheawesome.md`. Done when Saaz can read the instructions here, the old feed note is kept in `archive/`, and sessions stop printing the old pages.

## Saaz

- **Rerun `setup:voice` after pulling `main`.** Ready. It also turns off ElevenLabs' backup model, which can make the interviewer answer twice. Changes no code; updates Saaz's two ElevenLabs agents, with the tunnel address. Done when a spoken interview opens by introducing the problem instead of "Hi, thanks for joining."
- **Load the collected problems.** Ready. Pull, run `npm run load:problems -w @interviewer/server`, restart the server. SQL and machine learning problems also need `npm run build:sandbox -w @interviewer/server` once. Changes no code. Done when `/practice` lists them on Saaz's computer.
- **Check the rebuilt app screens at phone width.** Ready; the screens are on `main` (b4d6fb9) and all seven browser tests pass. Changes: `apps/web/src/pages`, only if something is broken. Also settle whether the mean of the scored areas is the right "overall" score. Done when Saaz has looked at each screen.
- **Remove the Agent-led design.** Waits on Saaz's go-ahead. The start-screen switch is already gone. Changes: `apps/server/src/interviewer`, start panel, shared session types. Done when Server-led is the only spoken design and checks pass. Aditya's spoken ending waits on this answer.
- **Finish the launch video.** In progress; picture finished, with no filmed clip. Changes: `apps/web/src/pages/landing/AnimaticThree.tsx`, `apps/web/public/animatic`, `apps/web/public/video`. Saaz is reviewing three exports. Before it is public: Aditya confirms the offers, the generated track's licence is checked, and Saaz points bridge-jobs.com at the app. Done when the video is final, the try-out switches are out, and `apps/web/public/animatic/` is off `main` or safe to deploy.
- **Make the landing page's claims true.** Waits on the landing page's look (same file). Changes: `apps/web/src/pages/landing/Landing.tsx`, `apps/web/public/landing/exchange-9.mp3`. Not true today: "Straight from past interviews", "Thousands of problems", the company names on the cards, and "An interviewer that remembers you". The app has 11 problems of its own; the 1,033 collected ones can't go on a public site yet. The offers line needs Aditya's confirmation, and the clip still says "slot" where the page says "booking". Done when each is true, reworded or built.
- **Split Home into Home and Problems, with a next-interview card.** Waits on Saaz's review of `docs/product-map.html` and on the phone-width check. Changes: `apps/web/src/pages`, problem topic tags. Done when Home leads with one suggested interview and says why.
- **Settle the landing page's look: lime or indigo, and the problems ring.** In progress, ring work uncommitted. Saaz leans lime. Changes: `apps/web/src/pages/landing`, then `apps/web/src/styles.css` for the app screens. Still to check: indigo mode, phone width, browser tests. Done when the choice is logged with a reason and the switch (`landing/accent.ts`), the losing rules and the unused card text are gone.

## Waiting on both

- Whether the collected NeetCode and LeetCode problems may go on a public site. Aditya says yes to using the text; Saaz hasn't answered. Needs what each permission letter covers, written down.
- Whether to build the LeetCode extension. Needs the same letter. The import is built.
- Whether GitHub should block code that fails its checks from `main`.
- Whether to make the repo private. It now also holds the collected problems, solutions and hidden tests (`data/problems/`).
- Whether to log every edit for an exact replay. Deferred on 2026-12-26; revisit when real users find the 5-second steps frustrating, or if replay becomes a main selling point. Design in Aditya's feed.
