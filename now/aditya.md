# Aditya, now
Updated: 2026-12-28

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
**Working on:** collecting facts about NeetCode's 1,670 problems with `scripts/neetcode-index.mjs` (pushed as faed078; full run finished 2026-12-28). He also has the text of the 1,033 free problems in `data/problems/problems.json` (git-ignored), not imported.
**Next:** check coverage, then add topic tags to our 11 problems.
**Open questions:**
- Do the letters cover showing NeetCode's text in a commercial app?
- `problems.json` lives in `data/problems/`, which git ignores. The repo is public, so keep it out of git.

## Asks
- Saaz: where is LeetCode's permission written down, what does it cover, and do you agree to drop the original-statements rule for licensed content?
- Saaz: rerun `setup:voice` after pulling. It fixes the opening line and stops double answers.
- Saaz: can Agent-led be deleted, and do you object to the interviewer ending spoken interviews itself?
**Where the code is:** `main` at 04db2a1, pushed. His server uses OpenAI because his Anthropic key is rejected.
