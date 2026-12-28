# Saaz, now
Updated: 2026-12-28

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** look them over, run the browser tests, check phone width. Then rerun `setup:voice` and try a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
**Working on:** `/animatic-3` (development only): 11 bars, about 21 seconds, picture finished. History: `docs/launch-video-research.md`.
**Next:** Saaz watches three new exports (copies in his Downloads): `exports/launch-video.mp4` (23 s), `launch-video-15s.mp4` (14.5 s, `?short`) and `launch-video-15s-vertical.mp4` (1080 by 1920). They have Jessica as the candidate and her lines in a large bubble. Their end card is the larger one Saaz rejected on 2026-12-28 (the page is back to the small one); re-export before sharing. Then: remove the try-out switches. Re-record landing clip `exchange-9.mp3` ("slot" should be "booking").
**Open questions:** lime or indigo: Saaz leans lime and wants to see both once more; the landing page's switch is removed (2026-12-28, lime shown), the video's is still there. In lime mode the landing page is the original layout (haze, mountains, smoke) with a lime accent, and the mountains hold a scroll scene (the interview room reads, asks, writes, then becomes the launch video) growing to full screen as you scroll, waiting on Saaz's verdict; dark sections, cards, a tilted screen and the video alone were rejected there. Saaz's "too many colours" is still open. Settled: offers line (Stripe is Saaz's, Amazon and Microsoft are Aditya's), sound stays as generated, Saaz repoints bridge-jobs.com. `apps/web/public/animatic/` still must not deploy as it is. Boards: `docs/brand-mood-board.html`, `docs/brand-mood-board-indigo.html`.

## Landing ring
**Working on:** the problems ring, reworked towards fastlane.ai's; every card now shows a drawing of its problem, some cards white, lime cards rejected. Uncommitted.
**Next:** Saaz judges it at full speed; then check indigo mode and phone width, and remove the unused card text.

## Shared notes
**Working on:** the now page is one section per chat, checked by `ctx.sh` for length and date; any chat deletes an ask once it is answered. Committed on local `main` (d7cf35f), not pushed. Explained in `docs/shared-notes-owners.html`.
**Next:** push it, so Aditya's chats get the checks too.

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Remove Agent-led and the start-screen switch now? Aditya's spoken ending waits on this.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: "straight from past interviews", "Thousands of problems" and the company names are not true yet (the app has 11 problems). Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: confirm Amazon and Microsoft are your offers, for the video and landing page.
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at 72cb911, pushed. `voice-designs` at 67afec2 and `app-landing` are older, pushed.
