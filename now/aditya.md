# Aditya, now
Updated: 2026-12-31

## Interviewer: sections, part feedback, custom tests
**Working on:** built and pushed to `main`. Part 2 waits for testing and complexity; feedback has Combined, Part 1 and Part 2; candidates can run a custom test; Agent-led is hidden.
**Next:** see replay and part feedback in any finished spoken interview. Fixing voice on his own ElevenLabs account is dropped.
**Open questions:**
- Can the interviewer stay on one section too long, now that questions aren't limited? The spoken interview decides it.

## Deploy
**Next:** the deploy settings for Server-led voice (`render.yaml`), then provider budgets.

## Replay
**Open questions:**
- Log every edit for an exact replay? Deferred; decided by whether real users find the 5-second steps frustrating, or replay becomes a main selling point.

## Problem data
**Working on:** all 1,033 collected problems are on `main` and work in the app; Aditya tried them, and ten covering every kind passed in real sandboxes.
His Mac is on the Supabase version: local Postgres 17 (Homebrew) with all 1,033 problems loaded.
Fixed and pushed (bdcb763): machine learning answers may be one unit off in the last rounded place, and the 10 weak follow-ups are replaced.
**Next:** Saaz loads the problems into the live database.
**Open questions:**
- Do the letters cover showing NeetCode's and LeetCode's text in a commercial app, and publishing it in this public repo? Decides whether these can go on a public site, and whether they must come out of the repo.

## Problems page
**Working on:** built and committed on his `main`, not pushed: `/problems` (suggestions, 12 bundles, filters, company styles), a next-interview card on Home, and a Problems link in the top bar.
**Next:** Aditya looks at it, then pushes.

## Asks
- Saaz: `Home.tsx`, `AppShell.tsx`, `Finished.tsx` and `History.tsx` change in Aditya's next push. On phones the top bar's links now sit on a second row. Please pull before more phone work on them.
- Saaz: bdcb763 is pushed. Please run `load:problems` against the live database and restart the server.
- Saaz: is `http://localhost:5173/**` in Supabase's allowed sign-in redirects? You tested on 5273.
- Saaz: where is LeetCode's permission written down, what does it cover, and do you agree to drop the original-statements rule for licensed content?
- Saaz: rerun `setup:voice` after pulling. It fixes the opening line and stops double answers.
**Where the code is:** `main`, pushed. His server uses OpenAI because his Anthropic key is rejected.
