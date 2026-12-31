# Saaz, now
Updated: 2026-12-30

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** try a real interview on a phone (room fixed and live, cb82157; seen with sample data only), run the browser tests, then `setup:voice` and a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
Posted 2026-12-30 (Saaz listened first). Source `/animatic-3`, exports by `scripts/export-video.mjs`, history in `docs/launch-video-research.md`. Channel art in `docs/youtube/`.
Music licence confirmed by Saaz.
"Free." is off the end card in all three cuts, re-exported 2026-12-30; the page's copy is live (1a86f33). The cut on YouTube and its description still say free.
**Next:** get ready for the public posts on LinkedIn and others (see `state/tasks.md`). A short vertical video needs new material.

## Landing ring
**Working on:** the problems ring. Every card is now a collected problem (Two Sum, Merge Intervals and 13 more, with 8 follow-ups) with a drawing of its own example, and a click starts it; a signed-out pick survives sign-up. Pushed and live (f50b49a, 2026-12-30). The live database now holds all 1,033 collected problems (2026-12-29).
**Next:** a signed-in click through on the live site, phone width, full-speed motion.
**Open questions:** what the permission letters cover. Company names on the cards are still placeholders. Do SQL and machine learning problems run live (needs `build:sandbox` on the live E2B account)?

## About page and founders
Live (e4bf04b): `/about`, founders row, top bar with only About and the start button, no "Free." on the page or share picture. Phone fixes pushed (full-screen video, bubble timing, hero clouds), not seen on a real phone. **Next:** Saaz tries them on his phone.

## Deploy
Live: www.bridge-jobs.com on OpenAI (`gpt-6.1-terra`, `gpt-6.2-sol`), replies streamed (a895a5a). Live and local each have their own voice agent; local voice needs `npm run dev:voice` running.
**Next:** Saaz: a spoken interview on each.
**Open questions:** which OpenAI models; Saaz called these out of date. Local first words took 1.7 to 4.4 s.

## Voice cost and paid version
A 40-minute spoken interview costs $3.20 of ElevenLabs; cutting it is not urgent. Paid version live and tried with real money 2026-12-30: free gets the first 3 spoken interviews, then 1 a week; $19 a month unlimited; terms at `/terms`; Saaz's account is comped (f5ad1bc).
**Next:** one real refund on live to prove a refund ends access (code 08dccf0 and the Stripe event are both in place). Saaz: ElevenLabs billing.

## Product, decided or waiting on Saaz
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: "no sign-in" and "Free." removed (Saaz, 2026-12-30); "Thousands of problems" stays. The company names on the cards are still placeholders.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Progress board
`progress.md` (done, by day) and `docs/board/index.html` (done and left on one page) exist; reminders in `scripts/ctx.sh` are uncommitted. **Next:** Saaz says whether to put the board on GitHub Pages and push.

## Asks
- Aditya: have the daily run fill your missing days in `progress.md`.
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at f5ad1bc, pushed 2026-12-30, live.
