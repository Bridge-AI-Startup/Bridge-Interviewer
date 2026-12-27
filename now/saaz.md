# Saaz, now
Updated: 2026-12-26

**Working on:** (1) The rebuilt app screens: `/practice` as a home with a start panel, feedback by area, a problem table and recent interviews; new `GET /api/problems`. Merged with Aditya's 2026-12-26 work, checks pass, still uncommitted. (2) The launch video cut `/animatic-3` (uncommitted, development only): 11 bars, about 21 seconds, close to finished. Research and history: `docs/launch-video-research.md`. (3) This shared-notes system.
**Next:** look over the app screens, run the browser tests, commit and push. Then rerun `setup:voice` and try a spoken interview. For the video: film Saaz for bars 5 to 7.
**Decided, not built:** the app picks the next interview and says why, from a goal the user sets; Home and Problems become separate pages. Drawn in `docs/product-map.html`, which Saaz has not reviewed.
**Open questions:**
- Does Saaz object to the interviewer ending spoken interviews itself (Aditya's 2026-12-26 ask)? Not answered.
- Remove Agent-led and the start-screen switch now? Aditya's spoken ending waits on this. Needs Saaz's go-ahead.
- App screens: is the mean of the scored areas the right "overall"? Phone width not checked.
- Launch video, before it is public: the offers line true of the founders, a licensed track, the address pointing at the app.
- Landing page: "straight from past interviews", "Thousands of problems" and the company names are not true yet (the app has 11 problems). Reword or build. Its example exchange and voices also await Saaz's verdict.
- Next-interview card: hide the problem title until the start? Are the picking rules in the 2026-12-24 feed note right?
- Build the LeetCode extension and import? Decided by `docs/leetcode-extension.html` and what LeetCode agreed to.
- Is a separate director still needed, or only event triggers?
- Fix the now page going stale with several chats? Three options in `docs/shared-notes-owners.html`; Claude recommends a section per chat plus two checks in `ctx.sh`. Needs Saaz's pick.
**Open asks:**
- Aditya: save the daily run's instructions in `.ctx/state/prompts/`, and remove the leftover `aditheawesome` feed and now page.
**Where the code is:** `main` at a730005, level with GitHub, plus the uncommitted app screens and video cut. `voice-designs` at 67afec2 and `app-landing` are older, pushed.
