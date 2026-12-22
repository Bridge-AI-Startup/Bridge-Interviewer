# Saaz, now
Updated: 2026-12-22

**Working on:** three things in separate chats, plus a proposal (not started) for a LeetCode browser extension and problem import: docs/leetcode-extension.html. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) The landing page: a coded page in docs/landing-site/ (`Site.tsx`, built to one `index.html`) now replaces the Framer copy. It has a self-playing hero, a pinned section where scrolling moves a 40-minute clock, a clickable walkthrough, a draggable shelf of real problems, eased scrolling and the real logo. It is a standalone file: not in the app, not hosted, Start buttons link nowhere. The Framer copy ("Bridge Landing (copy)", unpublished) and its components are no longer the plan. An app version of the page is parked on branch `app-landing` and is not the plan.
**Next:** try a spoken interview with the new room layout (call joins by itself, board under the problem, one-line test bar) and the fixes from the last one (replies wait for typing to pause; feedback knows how the interview ended). All built, none tried by voice.
**Open questions:**
- Agent-led or Server-led? One spoken run each did not separate them; needs the same problem in both, and a written idea of what counts as better.
- Is a separate director still needed, or only event triggers?
- Build the LeetCode extension and import? Saaz likes it; decided by reading docs/leetcode-extension.html and writing down what LeetCode agreed to.
- Keep the optional screen and voice recording, or remove it? If kept, how should it work? Decided by what the video adds to the report over the transcript, code timeline and test runs, against its cost (screen-share prompt, storage, ffmpeg). Maybe Aditya's to work out.
**Open asks:**
- Aditya (tentative): take the recording question: keep or remove, and how it should work if kept.
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** `main` and `voice-designs` are both at 67afec2, pushed. The checkout is on `main`, nothing uncommitted. The parked in-app landing page is on `app-landing`, pushed.
