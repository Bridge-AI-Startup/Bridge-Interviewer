# Saaz, now
Updated: 2026-12-22

**Working on:** three things in separate chats, plus a proposal (not started) for a LeetCode browser extension and problem import: docs/leetcode-extension.html. (1) Rethinking the interview from first principles: two voice designs built side by side, "Agent-led" (the ElevenLabs agent thinks) and "Server-led" (our server writes every reply), with a switch on the start screen. (2) This shared-notes system. (3) A landing page in Framer ("Bridge Landing (copy)", unpublished). Saaz lays it out himself; the AI brainstorms and makes elements. Structure chosen: hero (the silent captioned loop already there; no sound button), the gap (silent vs spoken practice), three things it does each with its own element, closing banner. Hero and gap components are done in the copy (gap: the same attempt in silence beside the same minutes out loud). The three card elements (it talks / it watches your code / it shows you what to work on) are done too; the section heading and card titles above them still carry the old "How it works" wording, for Saaz to change in Framer. A clickable one-interview walkthrough (talk, code, report) exists as a try-out in docs/landing-walkthrough/; not placed on the page, not decided. A whole coded landing page with fastlane-style interaction also exists as a try-out in docs/landing-site/; Saaz likes it more than the Framer copy; he has not yet said it replaces the Framer page. An app version of the page is parked on branch `app-landing` and is not the plan.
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
