# Saaz, now
Updated: 2026-12-27

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** look them over, run the browser tests, check phone width. Then rerun `setup:voice` and try a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
**Working on:** `/animatic-3` (development only): 11 bars, about 21 seconds, close to finished. Research and history: `docs/launch-video-research.md`.
**Next:** film Saaz for bars 5 to 7. Re-record landing clip `exchange-9.mp3`, which still says "slot" (the page now says "booking").
**Open questions:** before it is public, Amazon and Microsoft in the offers line must be confirmed (Stripe is true), the track licensed, the address pointing at the app. `apps/web/public/animatic/` must be removed before any deploy. Brand try-out, uncommitted on `main`: an accent switch on the video and landing page. Lime mode has acid lime (`#dff23c`), no mountains, and the launch video on a plain dark stage in place of the scroll demo (lime smoke was tried and rejected; the ending keeps its pink smoke); indigo mode is the old page. App screens are still indigo. Saaz strongly prefers lime but finds the page has too many colours; which extras go is open, and so is whether a "how it works" section should carry the explanation with the video as an extra. The switch must come out once chosen. Boards: `docs/brand-mood-board.html`, `docs/brand-mood-board-indigo.html`.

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
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at d7cf35f, one commit ahead of GitHub (the `ctx.sh` checks). `voice-designs` at 67afec2 and `app-landing` are older, pushed.
