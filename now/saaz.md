# Saaz, now
Updated: 2026-12-28

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** look them over, run the browser tests, check phone width. Then rerun `setup:voice` and try a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
**Working on:** `/animatic-3` (development only). Exported 2026-12-28 with the "AI interviewer" label, "Bridge agent" pill and voice bars on the candidate's bubble; copies in Saaz's Downloads (`bridge-launch-video.mp4` 23 s, `-15s.mp4`, `-15s-vertical.mp4`), made by `scripts/export-video.mjs`. Those three changes are uncommitted. History: `docs/launch-video-research.md`.
**Next:** Saaz listens to the export once, then posts. Short vertical video needs new material, not a framed copy. Check the new status chip in a real spoken interview.
**Open questions:** none on the cut. Settled: opening lines, offers line, feedback bars, Jessica's voice, no filmed clip, lime. Before posting: bridge-jobs.com must point at the live site. `apps/web/public/animatic/` still must not deploy as it is.

## Landing ring
**Working on:** the problems ring, reworked towards fastlane.ai's; every card now shows a drawing of its problem, some cards white, lime cards rejected. Uncommitted.
2026-12-28: drag and spin made smoother, drag works at every scroll point, and the rest of the page's motion got an efficiency pass (see feed). Uncommitted. Not yet seen at full frame rate.
**Next:** Saaz judges it at full speed; then check indigo mode and phone width, and remove the unused card text.

## Collected problems check
**Working on:** all 1,033 checked on Saaz's Mac (`npm run check:problems -w @interviewer/server`, no errors) and all 999 follow-ups read against their solutions: none wrong. 21 statements and 5 follow-up texts repaired. All uncommitted.
**Next:** commit when Saaz says so. Then load them (`load:problems`).
**Open questions:** machine learning answers are compared too strictly; 10 follow-ups only add a rule the tests can't check (both asked of Aditya).

## Shared notes
**Working on:** the now page is one section per chat, checked by `ctx.sh` for length and date; any chat deletes an ask once it is answered. Committed on local `main` (d7cf35f), not pushed. Explained in `docs/shared-notes-owners.html`.
**Next:** push it, so Aditya's chats get the checks too.

## Sign-up and landing links
**Working on:** required Google sign-up, then account setup, between the landing page's Start buttons and the app (Saaz chose this 2026-12-28; it replaces "no sign-in"). Nothing built yet.
**Next:** build it once the backend is chosen; reword "Free. No sign-in." on the landing page, video end card and Privacy page.
**Open questions:** Firebase (Claude's recommendation: already wired, has a local emulator) or Supabase (Saaz's first ask; needs a third project, and Docker to run locally)? What account setup asks for (goal, language, level).

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Remove Agent-led and the start-screen switch now? Aditya's spoken ending waits on this.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: "straight from past interviews", "Thousands of problems" and the company names are not true yet (the app has 11 problems). Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at 24c67d4, pushed 2026-12-28 with the landing page review. Not deployed.
