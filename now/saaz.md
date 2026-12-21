# Saaz, now
Updated: 2026-12-20

**Working on:** three things in separate chats. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) A landing page: Saaz will make it in Framer from a copy of bridge-jobs.com, using copy from docs/landing-page-screens/; nothing for it goes in apps/web.
**Next:** try a spoken interview in each design to see whether the interviewer moves to part 2 at the right moment. Multi-part problems are built (prepared harder follow-up parts, same for everyone, switched by voice with the screen following; see docs/two-voice-designs.html) but only tried by hand, without voice.
**Open questions:**
- Agent-led or Server-led? One spoken run each did not separate them; needs the same problem in both, and a written idea of what counts as better.
- Is a separate director still needed, or only event triggers?
- Landing page: does the Framer copy replace bridge-jobs.com outright (the AI's suggestion, since this is a pivot)? Depends on whether any employer conversations are still live.
**Open asks:**
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: commit your real `apps/server/src/storage/` files; `main` does not start without them.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** branch `voice-designs`; pushed up to the hidden transcript, multi-part problems not yet committed. `main` is behind it: it has no sign-in and the notes system, but not the voice designs or the cap removal.
