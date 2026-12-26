# Tasks

First version: 2026-12-22, from `main` e39f9fb and `ctx` 5de1d29. Owners are suggestions until each person agrees.

Both people's sessions load this list. When the user says "next", take their top task that isn't waiting on anything.
- One owner per outcome. Open tasks must not change the same files. A change to a shared file (`packages/shared`, models, `config.ts`, `context.ts`, `errors.ts`, `problems/index.ts`) lands first, on its own.
- Update a task's line when it starts, gets blocked or changes owner. Delete it when it's done. If two lines disagree, keep the newer one.

## Aditya

- **Bring back a spending limit.** Ready. Changes: server config, session model. Done when a guest can't exceed the limit.
- **Give text chat the prepared parts and a real ending.** Ready. Changes: `interviewer/prompts.ts`, `interviewer/director.ts`, `live.ts`, `conversation.ts`. Done when passing part 1 in text chat opens part 2 without being asked, and a finished interview, or one the candidate asks to stop, says goodbye and opens its report.
- **Let the interviewer end spoken interviews.** Waits on Saaz: whether Agent-led is removed first (same files). Changes: `apps/server/src/interviewer`, `voiceLlm.ts`, `live.ts`, the room page. Done when a finished spoken interview says goodbye and opens its report without a click, and the interviewer can't end one mid-problem.
- **Deploy to a public address.** Waits on the spending limit. Done when an interview works from a public link.
- **Test the code replay and wider feedback evidence where they weren't tried.** Ready. (1) A spoken interview, (2) one that reaches part 2, (3) the browser tests other than `e2e/report.spec.ts`; `text-interview.spec.ts` still expects the removed "3 remaining" message, so it likely fails. Done when all three are tried and any failures fixed.
- **Store problems in the database.** Waits on the LeetCode decision. Changes: problem index, shared types. Done when a saved problem runs a full interview.

## Saaz

- **Remove the Agent-led design and the start-screen switch.** Waits on Saaz's go-ahead. Changes: `apps/server/src/interviewer`, start panel, shared session types. Done when Server-led is the only spoken design and checks pass.

## Waiting on both

- Whether to build the LeetCode extension and import. Needs what LeetCode agreed to, written down.
- Whether GitHub should block code that fails its checks from `main`.
- Whether a daily Claude run may write to these notes.
- Whether to make the repo private.
- Whether to log every edit for an exact replay. Deferred on 2026-12-26; revisit when real users find the 5-second steps frustrating, or if replay becomes a main selling point. Design in Aditya's feed.
