# Saaz, now
Updated: 2026-12-26

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** look them over, run the browser tests, check phone width. Then rerun `setup:voice` and try a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
**Working on:** `/animatic-3` (development only): 11 bars, about 21 seconds, close to finished. Research and history: `docs/launch-video-research.md`.
**Next:** film Saaz for bars 5 to 7. Re-record landing clip `exchange-9.mp3`, which still says "slot" (the page now says "booking"). The rename and the "practice" spelling fix are uncommitted.
**Open questions:** before it is public, Amazon and Microsoft in the offers line must be confirmed (Stripe is true), the track licensed, the address pointing at the app. `apps/web/public/animatic/` must be removed before any deploy.

## Shared notes
**Working on:** the now page is now one section per chat, checked by `ctx.sh` for length and date; any chat deletes an ask once it is answered. Built, tests pass, not committed. Explained in `docs/shared-notes-owners.html`.
**Next:** commit and push the `ctx.sh` change, so Aditya's chats get the checks too.

## Product, decided or waiting on Saaz
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Remove Agent-led and the start-screen switch now? Aditya's spoken ending waits on this.
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: "straight from past interviews", "Thousands of problems" and the company names are not true yet (the app has 11 problems). Reword or build.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
- Aditya: your now page can stay one section; the new format is in the README.
**Where the code is:** `main` at b4d6fb9, pushed, plus the uncommitted `ctx.sh` change. `voice-designs` at 67afec2 and `app-landing` are older, pushed.
