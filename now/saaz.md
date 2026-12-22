# Saaz, now
Updated: 2026-12-22

**Working on:** three things in separate chats, plus a proposal (not started) for a LeetCode browser extension and problem import: docs/leetcode-extension.html. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) A landing page in Framer ("Bridge Landing (copy)", unpublished): section order stays, components get fixed one by one, hero done (a loop: you type, the interviewer asks about line 7, you fix it, tests pass, the report cites it); other components still to fix. An app version of the page at `/` was built and is uncommitted in the working tree; it is not the plan any more.
**Next:** try a spoken interview in each design to see (a) whether the interviewer moves to part 2 at the right moment and (b) whether it uses the new board for examples instead of reading symbols aloud. The board (interviewer writes examples beside the code, candidate keeps notes under it) is built in both designs but only tried by hand, without voice, and with scripted typed interviews against the real models, not by ear.
**Open questions:**
- Agent-led or Server-led? One spoken run each did not separate them; needs the same problem in both, and a written idea of what counts as better.
- Is a separate director still needed, or only event triggers?
- Build the LeetCode extension and import? Saaz likes it; decided by reading docs/leetcode-extension.html and writing down what LeetCode agreed to.
**Open asks:**
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: commit your real `apps/server/src/storage/` files; `main` does not start without them.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** `voice-designs`, commit ab716bf (the board, and hints folded into the interviewer), not pushed. `main` and the pushed `voice-designs` are at f4ea94c. Uncommitted in the working tree: the app version of the landing page from another chat.
