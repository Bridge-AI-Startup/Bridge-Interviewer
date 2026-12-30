# Saaz, now
Updated: 2026-12-29

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** try a real interview on a phone (room fixed and live, cb82157; seen with sample data only), run the browser tests, then `setup:voice` and a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
**Working on:** `/animatic-3` (development only). All three cuts exported again 2026-12-29 with the end card reading just "Free." and the board chip "Bridge agent wrote here"; copies in Saaz's Downloads (`bridge-launch-video.mp4` 23 s, `-15s.mp4`, `-15s-vertical.mp4`) and the landing page's copy replaced, made by `scripts/export-video.mjs`. The landing page's free lines also read "Free.". Uncommitted. History: `docs/launch-video-research.md`.
**Next:** Saaz listens to the export once, then posts. Short vertical video needs new material, not a framed copy. Check the new status chip in a real spoken interview.
**Open questions:** none on the cut. Settled: opening lines, offers line, feedback bars, Jessica's voice, no filmed clip, lime. bridge-jobs.com now points at the live site.

## Landing ring
**Working on:** the problems ring. Every card is now a collected problem (Two Sum, Merge Intervals and 13 more, with 8 follow-ups) with a drawing of its own example, and a click starts it; a signed-out pick survives sign-up. Uncommitted.
**Next:** Saaz said to load the collected problems into the live database (2026-12-29). Not done: it needs the loader run with the live `DATABASE_URL` from Render, then a restart of the Render service. Only after that push the cards. Then a signed-in click through, phone width, full-speed motion.
**Open questions:** what the permission letters cover. Company names on the cards are still placeholders.

## Deploy
Live: www.bridge-jobs.com; its voice agent calls Render. Local voice has its own agent: `npm run dev:voice` (uncommitted).
**Next:** Saaz: a spoken interview on each; an OpenAI key in the local `.env`.

## AI provider
Live runs on OpenAI (`gpt-6.1-terra`, `gpt-6.2-sol`). Streaming replies for it are uncommitted, so live spoken replies wait for the whole text.
**Open questions:** which OpenAI models; Saaz called these out of date.

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: the company names and "Thousands of problems" are not true yet (1,033 collected, loaded only locally). The cards themselves are now real collected problems. Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at cb82157, pushed 2026-12-29, live.
