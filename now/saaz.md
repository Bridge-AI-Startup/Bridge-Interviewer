# Saaz, now
Updated: 2027-01-01

## App screens
**Working on:** phone width. Signed-in screens checked at 375px on the live site 2026-12-31; three small room fixes are pushed (f9fc921).
**Next:** a spoken interview on a real phone, then the browser tests.
**Open questions:** is the mean of the scored areas the right "overall" score?

## Launch video
Posted 2026-12-30. History in `docs/launch-video-research.md`.
"Free." is off the end card in all three cuts, re-exported 2026-12-30; the page's copy is live (1a86f33). The cut on YouTube and its description still say free.
**Next:** get ready for the public posts on LinkedIn and others (see `state/tasks.md`). A short vertical video needs new material.

## Landing ring
**Working on:** the problems ring. Every card is now a collected problem (Two Sum, Merge Intervals and 13 more, with 8 follow-ups) with a drawing of its own example, and a click starts it; a signed-out pick survives sign-up. Pushed and live (f50b49a, 2026-12-30). The live database now holds all 1,033 collected problems (2026-12-29).
**Next:** a signed-in click through on the live site, phone width, full-speed motion.
**Open questions:** what the permission letters cover. Company tags on the cards are placeholders, to fix later (Saaz, 2026-12-31); the page's other claims are closed. Do SQL and machine learning problems run live (needs `build:sandbox` on the live E2B account)?

## About page and founders
Live (e4bf04b): `/about`, founders row, top bar with only About and the start button, no "Free." on the page or share picture. Phone fixes pushed (full-screen video, bubble timing, hero clouds), not seen on a real phone. **Next:** Saaz tries them on his phone.
"Log in" link in both top bars is live (18849cd): it leads to `/login` ("Welcome back", then `/practice`); on phones the top bar's button reads "Start". **Next:** Saaz tries a real log-in through it on the live site.

## Deploy
Live: www.bridge-jobs.com on OpenAI (`gpt-6.1-terra`, `gpt-6.2-sol`), replies streamed (a895a5a). Live and local each have their own voice agent; local voice needs `npm run dev:voice` running.
**Next:** Saaz: a spoken interview on each.
**Open questions:** which OpenAI models; Saaz called these out of date. Local first words took 1.7 to 4.4 s.

## Voice cost and paid version
A 40-minute spoken interview costs $3.20 of ElevenLabs; cutting it is not urgent. Paid version live and tried with real money 2026-12-30: free gets the first 3 spoken interviews, then 1 a week; $19 a month unlimited; terms at `/terms`; Saaz's account is comped (f5ad1bc).
ElevenLabs auto top-up is on, capped at $20 a month (about 10 interviews).
**Next:** raise the cap before the public posts.

## Product, decided or waiting on Saaz
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.
- Home redesign: Decided 2027-01-01: suggestions on Home by title, Problems only for browsing; drawn in `docs/app-home-and-problems/`. Built locally, not committed: Aditya's rules plug in at `upNext()` (`lib/upNext.ts`). **Next:** Saaz tries it and says what to change.

## Launch list (2027-01-01)
**Working on:** the launch list. A "coming soon" gate for the published site (everyone but accounts with Unlimited, lime countdown to 2027-01-03 18:10 Eastern) is live (e712690).
**Next:** Saaz says whether to change the live database password (it was shown in his terminal); Aditya pushes the Problems page; then the spoken interview, Vercel Pro, E2B's plan, the browser-test user.

## Grading and progress
Proposal written 2027-01-01 in `docs/grading-and-progress.html`: named behaviours per area, a pass readout in place of the overall mean, and progress that shows direction and passes by difficulty. Nothing built.
**Next:** Saaz says which parts to build; the small first steps are a rubric version on each report and "recent against earlier" on Home.
**Open questions:** are the draft behaviours right? Is "Would pass / Close / Not yet" the right overall readout?
