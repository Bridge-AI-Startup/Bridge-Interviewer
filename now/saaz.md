# Saaz, now
Updated: 2026-12-30

## App screens
**Working on:** the rebuilt screens (`/practice` as a home with a start panel, feedback by area, a problem table, recent interviews; `GET /api/problems`) are merged with Aditya's 2026-12-26 work, committed and pushed.
**Next:** try a real interview on a phone (room fixed and live, cb82157; seen with sample data only), run the browser tests, then `setup:voice` and a spoken interview.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
Posted 2026-12-30 (Saaz listened first). Source `/animatic-3`, exports by `scripts/export-video.mjs`, history in `docs/launch-video-research.md`. Channel art in `docs/youtube/`.
Music licence confirmed by Saaz.
**Next:** get ready for the public posts on LinkedIn and others (see `state/tasks.md`). A short vertical video needs new material.

## Landing ring
**Working on:** the problems ring. Every card is now a collected problem (Two Sum, Merge Intervals and 13 more, with 8 follow-ups) with a drawing of its own example, and a click starts it; a signed-out pick survives sign-up. Pushed and live (f50b49a, 2026-12-30). The live database now holds all 1,033 collected problems (2026-12-29).
**Next:** a signed-in click through on the live site, phone width, full-speed motion.
**Open questions:** what the permission letters cover. Company names on the cards are still placeholders. Do SQL and machine learning problems run live (needs `build:sandbox` on the live E2B account)?

## About page and founders
Live (df6c6ca): `/about` replaces Bridge Notes; the landing page has a founders row and no "Free." lines.
**Working on:** uncommitted, checks pass: "Free." out of the share tags and picture; top bar is only About plus the start button, on phones too; phone fixes (video opens full screen, question bubble timing, hero clouds).
**Next:** push, then Saaz tries the three phone fixes on his phone. Before the public posts: analytics, the YouTube channel. Review in the feed, 2026-12-30.

## Deploy
Live: www.bridge-jobs.com on OpenAI (`gpt-6.1-terra`, `gpt-6.2-sol`), replies streamed (a895a5a). Live and local each have their own voice agent; local voice needs `npm run dev:voice` running.
**Next:** Saaz: a spoken interview on each.
**Open questions:** which OpenAI models; Saaz called these out of date. Local first words took 1.7 to 4.4 s.

## Voice cost and paid version
Measured 2026-12-30: Server-led bills 400 ElevenLabs credits a minute, so a 40-minute interview is 16,000 credits ($3.20 list). The free limit is 3 interviews a day with no monthly limit.
Saaz: cutting voice cost is a major task but not urgent, staying on ElevenLabs for now; start thinking about a paid version on Stripe. Both are in `state/tasks.md`. Nothing built.
**Open questions:** the price, what stays free, and whether to put a monthly limit on free accounts before the public posts.

## Product, decided or waiting on Saaz
- Decided, not built: the app picks the next interview and says why; Home and Problems become separate pages. Drawn in `docs/product-map.html`, not reviewed by Saaz.
- Landing page: "no sign-in" and "Free." removed (Saaz, 2026-12-30); "Thousands of problems" stays. The company names on the cards are still placeholders.
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.

## Asks
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at df6c6ca, pushed 2026-12-30, live.
