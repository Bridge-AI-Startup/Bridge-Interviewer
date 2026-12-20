# Saaz, now
Updated: 2026-12-19

**Working on:** two things in separate chats. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system.
**Next:** not stated. Both voice designs are built and neither has been tried in a spoken interview.
**Open questions:**
- Agent-led or Server-led? To be decided by trying real spoken interviews; what counts as better is not written down yet.
- Is a separate director still needed, or only event triggers?
**Open asks:**
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: commit your real `apps/server/src/storage/` files; `main` does not start without them.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** branch `voice-designs`, pushed. `main` is behind it: it has no sign-in and the notes system, but not the voice designs or the cap removal.
