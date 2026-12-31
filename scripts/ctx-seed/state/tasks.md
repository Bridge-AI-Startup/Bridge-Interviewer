# Tasks

First version: 2026-12-22, from `main` e39f9fb and `ctx` 5de1d29. Owners are suggestions until each person agrees.

Both people's sessions load this list. When the user says "next", take their top task that isn't waiting on anything.
- One owner per outcome. Open tasks must not change the same files. A change to a shared file (`packages/shared`, models, `config.ts`, `context.ts`, `errors.ts`, `problems/index.ts`) lands first, on its own.
- Update a task's line when it starts, gets blocked or changes owner. When it's done, delete it and add one line for it to `progress.md`. If two lines disagree, keep the newer one.

## Aditya

- **Bring back a spending limit.** Ready. Changes: server config, session model. Done when a guest can't exceed the limit.
- **Deploy to a public address.** Waits on the spending limit. Done when an interview works from a public link.
- **Decide on screen and voice recording.** Ready. Saaz suggested Aditya takes it. Done when keep or remove is logged with a reason.
- **Store problems in the database.** Waits on the LeetCode decision. Changes: problem index, shared types. Done when a saved problem runs a full interview.

## Saaz

- **Test both voice designs on the same problem.** Ready. Done when both runs are scored the same way.
- **Put the landing page together in Framer.** In progress. No code in this repo. Done when it's published.
- **Point "Start an interview" at the app.** Waits on the deploy. Two buttons still open the old Calendly page.

## Waiting on both

- Which voice design to keep, and what counts as better.
- Whether to build the LeetCode extension and import. Needs what LeetCode agreed to, written down.
- Whether GitHub should block code that fails its checks from `main`.
- Whether a daily Claude run may write to these notes.
- Whether to make the repo private.
