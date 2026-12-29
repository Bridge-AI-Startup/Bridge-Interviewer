# Saaz, now
Updated: 2026-12-28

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
**Working on:** code is ready and uncommitted: voice replies on the main port under `/voice-llm`, `render.yaml` updated, `public/animatic/` left out of the build. Checks pass. Nothing is deployed.
**Next:** Saaz signs in to Vercel and Render; then Render service, Vercel project, DNS switch, and only then cancel Framer.
**Open questions:** deploy `main` now (guests, Firebase, MongoDB) or after the Supabase move?

## Supabase move and sign-up
On branch `supabase-move` (folder `../Bridge-Interviewer-supabase`): tables and data layer written, rest not. Next: confirm the Supabase project.

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Decided 2026-12-28: candidates get Server-led only; Agent-led's code stays for tests behind `VOICE_TRYOUT_DESIGNS`. Built, checks pass, uncommitted on `main`. Next: commit and push.
- Decided 2026-12-28: the landing page keeps Inter and Geist Mono.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: "straight from past interviews", "Thousands of problems" and the company names are not true yet (the app has 11 problems). Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at ebbd7d3, pushed 2026-12-28, plus the uncommitted Server-led-only setting. Not deployed.
