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
**Next:** Saaz decides whether the collected problems are loaded into the live database; until then, pushing this makes every card on the live site fail. Then a signed-in click through, phone width, full-speed motion, and removing the unused card text.
**Open questions:** may the collected problems go on the public site (Aditya's 2026-12-28 ask)? Company names on the cards are still placeholders.

## Deploy
Live: www.bridge-jobs.com; sign-in works.
**Next:** point the voice agent at Render (`setup:voice`), after the 12-30 credit reset. Saaz cancels Framer.

## AI provider
**Working on:** leaning towards OpenAI for replies and reports (more credits). The switch is `LLM_PROVIDER=openai` plus `OPENAI_API_KEY`; the OpenAI provider now streams replies. Uncommitted, `npm run check` passes.
**Next:** Saaz adds an OpenAI key locally and on Render, then times replies with `scripts/time-replies.ts` and tries a spoken interview.
**Open questions:** which OpenAI models. The code uses `gpt-6.1-terra` (conversation, director) and `gpt-6.2-sol` (report); Saaz called these out of date, and OpenAI's newest flagship is `gpt-6.3-astra` at four times Sol's price.

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: the company names and "Thousands of problems" are not true yet (1,033 collected, loaded only locally). The cards themselves are now real collected problems. Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at cb82157, pushed 2026-12-29, live.
