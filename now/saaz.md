# Saaz, now
Updated: 2026-12-24

**Working on:** three things in separate chats, plus a proposal (not started) for a LeetCode browser extension and problem import: docs/leetcode-extension.html. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) The landing page is now in the app at `/` (`apps/web/src/pages/landing`), replacing the Framer copy: scroll-driven hero, a scroll-through example exchange with generated voices and a whiteboard, a pick-your-weak-spot scene (plain scrolling) where the chosen note travels from this interview's report into the next interview's opening question ("An interviewer that remembers you", not true of the product yet), a ring of problem cards that opens into a wall (click a card to start that problem), a dark close. Every Start button creates a medium coding interview and opens it. The mode cards and "Your interviews" moved to `/practice`. All of it is committed and pushed. The older in-app page stays parked on branch `app-landing`. **Next:** try a spoken interview with the new room layout (call joins by itself, board under the problem, one-line test bar) and the fixes from the last one (replies wait for typing to pause; feedback knows how the interview ended). All built, none tried by voice.
**Also, uncommitted on `main`:** the app screens rebuilt as working screens (plain bar, no fog): `/practice` is a home with a start panel, feedback so far by area, a problem table and recent interviews; history rows and the report lead with the problem name and scores. New `GET /api/problems`. Also the landing page's problem cards, restyled as white sheets with the company first and each problem's real sentence and example (Saaz picked white, 2026-12-24).
**Decided, not built:** the app picks the next interview by default and says why (a "Your next interview" card on `/practice`); the library is the second path. Needs topic tags on problems and the interviewer reading past reports.
**Open questions:**
- Next-interview card: hide the problem's title until the interview starts? Are the picking rules in the 2026-12-24 feed note right?
- App rebuild: is the mean of the scored areas the right "overall" score? Does Saaz like the new screens? Browser tests and phone width not run.
- Launch video: storyline decided (freeze, practice, after). A first-pass storyboard is at docs/launch-video-storyboard.html; does Saaz agree with it shot by shot? The rough cut at `/animatic` (uncommitted) shows the old story. Still needed: a licensed track, real voices, filming.
- Landing page exchange: one turn at a time (decided). It has generated voices behind a Listen button; Saaz has still to say whether the two voices sound right.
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
**Where the code is:** `main` is at f5bb076, pushed (the landing page rework and the Bridge Notes page at `/notes`). `voice-designs` is at 67afec2, pushed. The older in-app landing page is on `app-landing`, pushed.
