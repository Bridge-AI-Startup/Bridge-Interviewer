# Aditya, now
Updated: 2026-12-29

## Interviewer: sections, part feedback, custom tests
**Working on:** built and pushed to `main`. Part 2 waits for testing and complexity; feedback has Combined, Part 1 and Part 2; candidates can run a custom test; Agent-led is hidden.
**Next:** check his ElevenLabs credits, since both agents refuse calls as of 11:55 PM. Then start the app and a new tunnel, rerun `setup:voice`, and do one spoken Server-led interview through part 2.
**Open questions:**
- Can the interviewer stay on one section too long, now that questions aren't limited? The spoken interview decides it.

## Deploy
**Next:** the deploy settings for Server-led voice (`render.yaml`), then provider budgets.

## Replay
**Open questions:**
- Log every edit for an exact replay? Deferred; decided by whether real users find the 5-second steps frustrating, or replay becomes a main selling point.

## Problem data
**Working on:** all 1,033 collected problems passed the checks and are in the repo (`data/problems/`), on `main`.
His Mac is on the Supabase version: local Postgres 17 (Homebrew) with all 1,033 problems loaded.
**Next:** confirm he can sign in at localhost:5173, then try each kind in the browser, rerun the browser tests, loosen the machine learning comparison.
**Open questions:**
- Do the letters cover showing NeetCode's and LeetCode's text in a commercial app, and publishing it in this public repo? Decides whether these can go on a public site, and whether they must come out of the repo.

## Asks
- Saaz: is `http://localhost:5173/**` in Supabase's allowed sign-in redirects? You tested on 5273.
- Saaz: where is LeetCode's permission written down, what does it cover, and do you agree to drop the original-statements rule for licensed content?
- Saaz: rerun `setup:voice` after pulling. It fixes the opening line and stops double answers.
- Saaz: do you object to the interviewer ending spoken interviews itself?
**Where the code is:** `main`, pushed. His server uses OpenAI because his Anthropic key is rejected.
