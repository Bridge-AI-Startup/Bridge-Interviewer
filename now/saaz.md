# Saaz, now
Updated: 2026-12-22

**Working on:** three things in separate chats, plus a proposal (not started) for a LeetCode browser extension and problem import: docs/leetcode-extension.html. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) A landing page, now built in the app instead of Framer: `/` is the landing page (headline, one-click Start, an example report with clickable cited moments, how it works) and the old start screen moved to `/practice`. Uncommitted. But Saaz now likes the Framer copy better (2026-12-22), so which one ships is open; the Framer copy is unpublished and still has old hiring-era parts.
**Next:** try a spoken interview in each design to see (a) whether the interviewer moves to part 2 at the right moment and (b) whether it uses the new board for examples instead of reading symbols aloud. The board (interviewer writes examples beside the code, candidate keeps notes under it) is built in both designs but only tried by hand, without voice, and is not committed.
**Open questions:**
- Agent-led or Server-led? One spoken run each did not separate them; needs the same problem in both, and a written idea of what counts as better.
- Is a separate director still needed, or only event triggers?
- Build the LeetCode extension and import? Saaz likes it; decided by reading docs/leetcode-extension.html and writing down what LeetCode agreed to.
**Open asks:**
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: commit your real `apps/server/src/storage/` files; `main` does not start without them.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** `main` and `voice-designs`, both pushed at f4ea94c (voice designs, multi-part problems, speed 1.2). Uncommitted in the working tree: the board, and a landing page from another chat.
