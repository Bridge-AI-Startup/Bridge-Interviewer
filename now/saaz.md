# Saaz, now
Updated: 2026-12-20

**Working on:** three things in separate chats. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) A landing page: research done (docs/landing-page-vibes/), style not yet picked.
**Next:** build multi-part problems (prepared harder follow-up parts, same for everyone; invented what-ifs talk-only; interviews may end early). The on-screen design is being agreed first. Both voice designs have had one spoken interview each and both worked.
**Open questions:**
- Agent-led or Server-led? One spoken run each did not separate them; needs the same problem in both, and a written idea of what counts as better.
- Is a separate director still needed, or only event triggers?
- Which landing page style? Saaz picks from the six in docs/landing-page-vibes/.
**Open asks:**
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: commit your real `apps/server/src/storage/` files; `main` does not start without them.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** branch `voice-designs`, pushed. `main` is behind it: it has no sign-in and the notes system, but not the voice designs or the cap removal.
