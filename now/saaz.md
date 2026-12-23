# Saaz, now
Updated: 2026-12-22

**Working on:** three things in separate chats, plus a proposal (not started) for a LeetCode browser extension and problem import: docs/leetcode-extension.html. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) The landing page is now in the app at `/` (`apps/web/src/pages/landing`), replacing the Framer copy: self-playing hero, a pinned section where scrolling moves a 40-minute clock, a clickable walkthrough, a draggable shelf of real problems, eased scrolling. Every Start button creates a medium coding interview and opens it. The mode cards and "Your interviews" moved to `/practice`. Committed on `main`: 4277c3c (pushed), 2efdc9a (full-screen scenes) and 327f652 (problems as a ring of dark cards that opens into a blurred wall before the closing); the last two not pushed. The try-out copies in docs/landing-site/ and docs/landing-walkthrough/ are now older than the app's. The older in-app page stays parked on branch `app-landing`. **Next:** try a spoken interview with the new room layout (call joins by itself, board under the problem, one-line test bar) and the fixes from the last one (replies wait for typing to pause; feedback knows how the interview ended). All built, none tried by voice.
**Open questions:**
- Landing page exchange: running column or one turn at a time (a switch on the page shows both)? It now has generated voices behind a Listen button, at 1.25 speed, with a timeline of real playing time; Saaz has still to say whether the two voices sound right.
- Landing page: "Now you try" is now a pick-your-weak-spot scene that opens a piece of the report. Its three cases and the exchange are written examples; both need a real session's words. Does Saaz like the scene?
- Agent-led or Server-led? One spoken run each did not separate them; needs the same problem in both, and a written idea of what counts as better.
- Is a separate director still needed, or only event triggers?
- Build the LeetCode extension and import? Saaz likes it; decided by reading docs/leetcode-extension.html and writing down what LeetCode agreed to.
- Keep the optional screen and voice recording, or remove it? If kept, how should it work? Decided by what the video adds to the report over the transcript, code timeline and test runs, against its cost (screen-share prompt, storage, ffmpeg). Maybe Aditya's to work out.
- Landing page claims problems come "straight from past interviews at companies and LeetCode". Not true yet: build the feature or reword before going public. The company names on the cards are random placeholders too. So is "Thousands of problems" (the app has 11).
**Open asks:**
- Aditya (tentative): take the recording question: keep or remove, and how it should work if kept.
- Aditya: pull `main` once so your Claude Code sessions start syncing.
- Aditya: say if you disagree with "work on `main` unless asked for a branch" replacing the PR rule.
- Aditya: for voice, put the ElevenLabs key and agent id in your own `apps/server/.env`.
**Where the code is:** `main` is at 327f652 locally, two commits ahead of GitHub (4277c3c), not pushed. Uncommitted on `main`: the 40 minutes scene swapped for a scroll-through interview exchange with sound (`Landing.tsx`, clips in `apps/web/public/landing/`). `voice-designs` is at 67afec2, pushed. The older in-app landing page is on `app-landing`, pushed.
