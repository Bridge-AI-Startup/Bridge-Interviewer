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
**Working on:** the full import of the 1,033 collected problems (text as collected, Aditya's choice) into his local database. Plain problems, SQL and lessons are done; trees, lists and classes and the last machine learning ones are running.
**Next:** rerun failures, clean leaked retry notes out of "expected approach" text, read samples, try each kind in the browser. Get the problem data to Saaz.
**Open questions:**
- How does Saaz get the problem data? Aditya asked for it in GitHub; this repo is public, so Claude asked him first (private repo suggested).
- Do the letters cover showing NeetCode's and LeetCode's text in a commercial app? Decides whether these can go on a public site.

## Asks
- Saaz: where is LeetCode's permission written down, what does it cover, and do you agree to drop the original-statements rule for licensed content?
- Saaz: rerun `setup:voice` after pulling. It fixes the opening line and stops double answers.
- Saaz: can Agent-led be deleted, and do you object to the interviewer ending spoken interviews itself?
**Where the code is:** `main` at b43492e, pushed. His server uses OpenAI because his Anthropic key is rejected.
