# Tasks

Updated: 2026-12-26 (daily run), from `main` 356d520 and `ctx` 75cd7bc. Owners are suggestions until each person agrees.

Both people's sessions load this list. When the user says "next", take their top task that isn't waiting on anything.
- One owner per outcome. Open tasks must not change the same files. A change to a shared file (`packages/shared`, models, `config.ts`, `context.ts`, `errors.ts`, `problems/index.ts`) lands first, on its own.
- Update a task's line when it starts, gets blocked or changes owner. Delete it when it's done. If two lines disagree, keep the newer one.

## Aditya

- **Let the interviewer end spoken interviews.** Waits on Saaz: whether Agent-led is removed first (same files). Changes: `apps/server/src/interviewer`, `voiceLlm.ts`, `live.ts`, the room page. Done when a finished spoken interview says goodbye and opens its report without a click, and the interviewer can't end one mid-problem.
- **Make the deploy settings cover Server-led voice.** Ready. Changes: `render.yaml`. It has neither `VOICE_LLM_SECRET` nor `ELEVENLABS_SERVER_AGENT_ID`, and voice replies listen on a second port, `VOICE_LLM_PORT`. Done when the settings list both values and say how ElevenLabs reaches that port.
- **Deploy to a public address.** Waits on the deploy settings and the landing page claims. Before it goes live, Aditya sets monthly budgets or alerts at ElevenLabs, the AI provider and E2B: the app has no limit across everyone. Done when a spoken interview works from a public link.
- **Test the code replay and wider feedback evidence where they weren't tried.** Ready. (1) A spoken interview, (2) one that reaches part 2, (3) the browser tests other than `e2e/report.spec.ts`; `text-interview.spec.ts` was fixed and passes. Done when all three are tried and any failures fixed.
- **Store problems in the database.** Waits on the LeetCode decision and on Saaz pushing the app screens. Changes: problem index, shared types. Keep `GET /api/problems` working. Done when a saved problem runs a full interview.

## Saaz

- **Push the rebuilt app screens.** In progress, uncommitted since 2026-12-23. Changes: `apps/web/src/pages`, `packages/shared/src/problems.ts`, new `GET /api/problems`. Done when it is on `main` with checks passing. Merged with `main` a730005 on 2026-12-26 and checks pass; still uncommitted. Left: Saaz's look at the screens, the browser tests, commit and push. Lands before anything else that touches shared types.
- **Rerun `setup:voice` after pulling `main`.** Ready. Changes no code; updates Saaz's two ElevenLabs agents, with the tunnel address. Done when a spoken interview opens by introducing the problem instead of "Hi, thanks for joining."
- **Remove the Agent-led design and the start-screen switch.** Waits on Saaz's go-ahead and on the app screens. Changes: `apps/server/src/interviewer`, start panel, shared session types. Done when Server-led is the only spoken design and checks pass. Aditya's spoken ending waits on this answer.
- **Finish the launch video cut.** In progress. Changes: `apps/web/src/pages/landing/Animatic.tsx`, `apps/web/public/animatic`. Needs a five-second webcam clip from Saaz. Done when the picture is agreed; remove the generated audio before a deploy.
- **Make the landing page's claims true.** Ready. Changes: `apps/web/src/pages/landing/Landing.tsx`. "Straight from past interviews", "Thousands of problems" and the company names on the cards don't match the app's 11 original problems. Done when each is reworded or built.
- **Split Home into Home and Problems, with a next-interview card.** Waits on the app screens and on Saaz's review of `docs/product-map.html`. Changes: `apps/web/src/pages`, problem topic tags. Done when Home leads with one suggested interview and says why.

## Waiting on both

- Whether to build the LeetCode extension and import. Needs what LeetCode agreed to, written down.
- Whether GitHub should block code that fails its checks from `main`.
- Whether to make the repo private.
- Whether to log every edit for an exact replay. Deferred on 2026-12-26; revisit when real users find the 5-second steps frustrating, or if replay becomes a main selling point. Design in Aditya's feed.
