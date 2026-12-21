# Saaz, now
Updated: 2026-12-20

**Working on:** three things in separate chats, plus a proposal (not started) for a LeetCode browser extension and problem import: docs/leetcode-extension.html. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) A landing page: Saaz will make it in Framer from a copy of bridge-jobs.com, which then replaces the current site (hiring pitch dropped), using copy from docs/landing-page-screens/; nothing for it goes in apps/web. The copy's code components and most Home text are already adapted (unpublished); nav, closing banner and signals tab labels still carry the old wording.
**Next:** try a spoken interview in each design to see whether the interviewer moves to part 2 at the right moment. Multi-part problems are built (prepared harder follow-up parts, same for everyone, switched by voice with the screen following; see docs/two-voice-designs.html) but only tried by hand, without voice.
**Open questions:**
- Agent-led or Server-led? One spoken run each did not separate them; needs the same problem in both, and a written idea of what counts as better.
- Is a separate director still needed, or only event triggers?
- Build the LeetCode extension and import? Saaz likes it; decided by reading docs/leetcode-extension.html and writing down what LeetCode agreed to.
**Open asks:**
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: commit your real `apps/server/src/storage/` files; `main` does not start without them.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** `main`, pushed (merge 336b0fa): it now has both voice designs, no free-interview cap and multi-part problems. Branch `voice-designs` is at the same point and stays for follow-up fixes.
