# Saaz, now
Updated: 2026-12-30

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** try a real interview on a phone (room fixed and live, cb82157; seen with sample data only), run the browser tests, then `setup:voice` and a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
**Working on:** `/animatic-3` (development only). All three cuts exported again 2026-12-29 with the end card reading just "Free." and the board chip "Bridge agent wrote here"; copies in Saaz's Downloads (`bridge-launch-video.mp4` 23 s, `-15s.mp4`, `-15s-vertical.mp4`) and the landing page's copy replaced, made by `scripts/export-video.mjs`. The landing page's free lines also read "Free.". Uncommitted. History: `docs/launch-video-research.md`.
**Next:** Saaz listens to the export once, then posts. YouTube channel picture, thumbnail, banner, LinkedIn banners, title and description are ready in `docs/youtube/` (copies in Downloads), not uploaded. Short vertical video needs new material, not a framed copy. Check the new status chip in a real spoken interview.
**Open questions:** none on the cut. Settled: opening lines, offers line, feedback bars, Jessica's voice, no filmed clip, lime. bridge-jobs.com now points at the live site.

## Landing ring
**Working on:** the problems ring. Every card is now a collected problem (Two Sum, Merge Intervals and 13 more, with 8 follow-ups) with a drawing of its own example, and a click starts it; a signed-out pick survives sign-up. Pushed and live (f50b49a, 2026-12-30). The live database now holds all 1,033 collected problems (2026-12-29).
**Next:** a signed-in click through on the live site, phone width, full-speed motion.
**Open questions:** what the permission letters cover. Company names on the cards are still placeholders. Do SQL and machine learning problems run live (needs `build:sandbox` on the live E2B account)?

## Founders note
**Working on:** built twice so Saaz can pick one: a row on the landing page's closing screen and two portraits on `/notes` (`apps/web/src/pages/landing/founders.ts`). Uncommitted, checks pass.
**Next:** Saaz picks one; the other is removed. Then the questions list and a fuller footer (leaning, not agreed).
**Open questions:** which photo is whose (assumed by order); the wording; Aditya's school.

## Deploy
Live: www.bridge-jobs.com on OpenAI (`gpt-6.1-terra`, `gpt-6.2-sol`), replies streamed (a895a5a). Live and local each have their own voice agent; local voice needs `npm run dev:voice` running.
**Next:** Saaz: a spoken interview on each.
**Open questions:** which OpenAI models; Saaz called these out of date. Local first words took 1.7 to 4.4 s.

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: the company names and "Thousands of problems" are not true yet (1,033 collected, loaded only locally). The cards themselves are now real collected problems. Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at f50b49a, pushed 2026-12-30, live.
