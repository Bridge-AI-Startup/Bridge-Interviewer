# Saaz, now
Updated: 2026-12-29

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** look them over, run the browser tests, check phone width. Then rerun `setup:voice` and try a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
**Working on:** `/animatic-3` (development only). Exported 2026-12-28 with the "AI interviewer" label, "Bridge agent" pill and voice bars on the candidate's bubble; copies in Saaz's Downloads (`bridge-launch-video.mp4` 23 s, `-15s.mp4`, `-15s-vertical.mp4`), made by `scripts/export-video.mjs`. Those three changes are uncommitted. History: `docs/launch-video-research.md`.
**Next:** Saaz listens to the export once, then posts. Short vertical video needs new material, not a framed copy. Check the new status chip in a real spoken interview.
**Open questions:** none on the cut. Settled: opening lines, offers line, feedback bars, Jessica's voice, no filmed clip, lime. Before posting: bridge-jobs.com must point at the live site.

## Landing ring
**Working on:** the problems ring, reworked towards fastlane.ai's; every card now shows a drawing of its problem, some cards white, lime cards rejected. Uncommitted.
2026-12-28: drag and spin made smoother, drag works at every scroll point, and the rest of the page's motion got an efficiency pass (see feed). Uncommitted. Not yet seen at full frame rate.
**Next:** Saaz judges it at full speed; then check indigo mode and phone width, and remove the unused card text.

## Collected problems check
Done and pushed (1f53fa1): `check:problems`, 26 repairs, all 999 follow-ups read, none wrong. Next: `load:problems`. Open with Aditya: machine learning comparison too strict; 10 follow-ups add only an uncheckable rule.

## Deploy
**Working on:** Supabase move merged to `main` and pushed; hosted tables made; Render service `interviewer-api` created (free instance), not yet starting.
**Next:** Saaz adds `DATABASE_URL`, `SIGNING_SECRET`, `E2B_API_KEY` and the AI and ElevenLabs keys on Render, and signs in to Vercel. Then the Vercel project, sign-in redirects, voice setup, DNS, cancel Framer.
**Open questions:** none. Old Bridge's server is suspended, so Bridge Shorts is down.

## AI provider
**Working on:** leaning towards OpenAI for replies and reports (more credits). The switch is `LLM_PROVIDER=openai` plus `OPENAI_API_KEY`; the OpenAI provider now streams replies. Uncommitted, `npm run check` passes.
**Next:** Saaz adds an OpenAI key locally and on Render, then times replies with `scripts/time-replies.ts` and tries a spoken interview.
**Open questions:** which OpenAI models. The code uses `gpt-6.1-terra` (conversation, director) and `gpt-6.2-sol` (report); Saaz called these out of date, and OpenAI's newest flagship is `gpt-6.3-astra` at four times Sol's price.

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Decided 2026-12-28: candidates get Server-led only; Agent-led's code stays for tests behind `VOICE_TRYOUT_DESIGNS`. Committed (cdd4782), not pushed.
- Decided 2026-12-28: the landing page keeps Inter and Geist Mono.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: "straight from past interviews", "Thousands of problems" and the company names are not true yet (the app has 11 problems). Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at 288089a, pushed 2026-12-29, with the Supabase move. Server created on Render, not live.
