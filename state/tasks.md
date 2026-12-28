# Tasks

Updated: 2026-12-27 (daily run), from `main` 04db2a1 and `ctx` efb8a9c. Owners are suggestions until each person agrees.

Both people's sessions load this list. When the user says "next", take their top task that isn't waiting on anything.
- One owner per outcome. Open tasks must not change the same files. A change to a shared file (`packages/shared`, models, `config.ts`, `context.ts`, `errors.ts`, `problems/index.ts`) lands first, on its own.
- Update a task's line when it starts, gets blocked or changes owner. Delete it when it's done. If two lines disagree, keep the newer one.

## Aditya

- **Let the interviewer end spoken interviews.** Waits on Saaz: whether Agent-led is removed first (same files). Changes: `apps/server/src/interviewer`, `voiceLlm.ts`, `live.ts`, the room page. Done when a finished spoken interview says goodbye and opens its report without a click, and the interviewer can't end one mid-problem.
- **Make the deploy settings cover Server-led voice.** Ready. Changes: `render.yaml`. It has neither `VOICE_LLM_SECRET` nor `ELEVENLABS_SERVER_AGENT_ID`, and voice replies listen on a second port, `VOICE_LLM_PORT`. Done when the settings list both values and say how ElevenLabs reaches that port.
- **Get voice calls working again on Aditya's ElevenLabs account.** Blocked on Aditya: since 11:55 PM on 2026-12-26 both agents refuse calls ("agent not available"). Check credits in the ElevenLabs dashboard; the last interview used 49,085. Then do one spoken Server-led interview through part 2. Done when it moves on at the right time and never answers twice.
- **Deploy to a public address.** Waits on the deploy settings and the landing page claims, and on Saaz removing `apps/web/public/animatic/` (generated voices and an unlicensed track). Before it goes live, Aditya sets monthly budgets or alerts at ElevenLabs, the AI provider and E2B: the app has no limit across everyone. Done when a spoken interview works from a public link.
- **Test the code replay and wider feedback evidence in a spoken interview.** Waits on voice calls working. All seven browser tests pass on 2026-12-26. Done when a spoken interview that reaches part 2 replays and gets part feedback.
- **Import the collected problems into the database.** In progress (Aditya). The code is pushed; the full import is running on Aditya's Mac (plain, SQL and lessons done). Getting the data to Saaz waits on Aditya choosing where. Changes: `apps/server/src/problems`, `apps/server/src/runner`, `apps/server/scripts/import-problems.ts`. Putting them on a public site waits on Saaz and on what the permission letters cover. Done when every problem that passes the checks runs a full interview, and failures are listed.
- **Share the daily run's instructions and clear the old `aditheawesome` pages.** Ready. Saaz asked for both on 2026-12-26. Changes: `.ctx/state/prompts/`, `.ctx/feed/aditheawesome.md`, `.ctx/now/aditheawesome.md`. Done when Saaz can read the instructions here, the old feed note is kept in `archive/`, and sessions stop printing the old pages.

## Saaz

- **Rerun `setup:voice` after pulling `main`.** Ready. It also turns off ElevenLabs' backup model, which can make the interviewer answer twice. Changes no code; updates Saaz's two ElevenLabs agents, with the tunnel address. Done when a spoken interview opens by introducing the problem instead of "Hi, thanks for joining."
- **Push the now-page checks in `scripts/ctx.sh`.** Ready to push: committed on Saaz's computer as d7cf35f on 2026-12-27, waiting on Saaz's go-ahead. Changes: `scripts/ctx.sh` and its tests. Done when it is on `main` with checks passing.
- **Check the rebuilt app screens at phone width.** Ready; the screens are on `main` (b4d6fb9) and all seven browser tests pass. Changes: `apps/web/src/pages`, only if something is broken. Also settle whether the mean of the scored areas is the right "overall" score. Done when Saaz has looked at each screen.
- **Remove the Agent-led design.** Waits on Saaz's go-ahead. The start-screen switch is already gone. Changes: `apps/server/src/interviewer`, start panel, shared session types. Done when Server-led is the only spoken design and checks pass. Aditya's spoken ending waits on this answer.
- **Finish the launch video cut.** In progress. Changes: `apps/web/src/pages/landing/AnimaticThree.tsx`, `apps/web/public/animatic`. Needs a five-second webcam clip from Saaz. Before it is public: confirm the Amazon and Microsoft offers, license the track, and point the address at the app. Done when the video is final and `apps/web/public/animatic/` is off `main`.
- **Make the landing page's claims true.** Ready. Changes: `apps/web/src/pages/landing/Landing.tsx`, `apps/web/public/landing/exchange-9.mp3`. "Straight from past interviews", "Thousands of problems" and the company names on the cards don't match the app's 11 original problems. The offers line needs Amazon and Microsoft confirmed, and the clip still says "slot" where the page says "booking". Done when each is true, reworded or built.
- **Split Home into Home and Problems, with a next-interview card.** Waits on Saaz's review of `docs/product-map.html` and on the phone-width check. Changes: `apps/web/src/pages`, problem topic tags. Done when Home leads with one suggested interview and says why.
- **Pick the brand accent.** Waits on Saaz, who is comparing lime and other directions in `docs/brand-directions.html`. Changes: `apps/web/src/styles.css`, landing page, launch video. Done when the choice is logged with a reason.

## Waiting on both

- Whether to build the LeetCode extension and import. Needs what LeetCode agreed to, written down.
- Whether GitHub should block code that fails its checks from `main`.
- Whether to make the repo private.
- Whether to log every edit for an exact replay. Deferred on 2026-12-26; revisit when real users find the 5-second steps frustrating, or if replay becomes a main selling point. Design in Aditya's feed.
