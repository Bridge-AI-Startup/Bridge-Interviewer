# Saaz

2026-12-17 finding: main does not start. `apps/server/src/storage/` (types.ts, local.ts, s3.ts) was never pushed
  why: the `storage/` line in .gitignore also matched that source folder; CI has failed on main since milestone 5
2026-12-17 ask (Aditya): commit your real `apps/server/src/storage/` files
  why: the ignore rule is narrowed to `/apps/server/storage/` on branch saaz/status-and-sync, so they will show as untracked
2026-12-17 finding: Saaz's machine runs on stand-in storage files written by Claude from how the module is used
  why: to get the app running locally; recording is untested with them, so treat recording bugs from Saaz with suspicion
2026-12-17 decision: shared context moves to this `ctx` branch, synced by hooks, pushed separately from code
  why: decisions and thinking should reach the other person within minutes, without waiting for a code merge or a conversation
  rejected: a second repo (more setup for a prototype). Raised by Claude
  rejected: keeping `context/` alongside the feed as a second system (Saaz wants one system)
  note: replaces "shared context is plain markdown, merged through PRs". `context/` stays on the code branches until Aditya agrees
2026-12-17 decision: notes record rejected options and opinions with the reason, not only what was chosen
  why: stops the other person or their AI proposing the same thing again. Raised by Saaz
2026-12-17 rejected: filtering notes for secrets or personal data before pushing
  why: scrappy prototype, speed first. Raised by Claude, rejected by Saaz
2026-12-17 leaning: a scheduled reconciler AI will match notes to code and CI, promote them into `state/` and archive old ones
  why: fixes feed bloat and notes drifting from code. Not built yet; wait for real notes first
2026-12-17 working-on: Saaz is play-testing the app as a new user (text mode) and building this context system
2026-12-17 ask (Aditya): to join, merge the PR from saaz/status-and-sync and use Claude Code; your name here comes from `git config ctx.name`, else the first word of `git config user.name`
2026-12-17 decision: capture is by instruction, not a forced second pass: a reminder on each prompt tells the AI to append notes, and the Stop hook only pushes
  why: forcing an extra AI turn after every reply costs time and tokens
  rejected: a Stop hook that blocks until the AI reviews the turn (slow, expensive). Raised by Claude
2026-12-17 finding: the hooks are built and tested on Saaz's machine (scripts/ctx.sh, .claude/settings.json on branch saaz/status-and-sync); notes travel both ways
2026-12-17 decision: the notes system (scripts, hooks, ignore fix) was pushed straight to main, no PR; branch saaz/status-and-sync no longer exists
  why: a PR would park the switch until reviewed, and the point is that Aditya's AI learns of it right away. main has no branch protection and CI was already red
  rejected: opening a PR for Aditya to review first (too slow for this). Raised by Claude, rejected by Saaz
2026-12-17 ask (Aditya): pull main once. After that your Claude Code sessions sync notes and main on their own
2026-12-17 leaning: replace the "work on a branch and open a PR" rule with branch protection that only requires CI to pass
  why: the notes branch now carries the context a PR review used to; CI as a gate is the part worth keeping. Aditya wrote the rule, so this needs his view
2026-12-17 decision: no sign-in screen for now; each browser is an anonymous Firebase guest (branch `guest-access`, not merged yet)
  why: Saaz wants to reach the interview in one click while testing what the product is like. Server token checks, privacy and the 3-interview cap are unchanged
  rejected: dropping the server token check (raised and rejected by Claude: interviews would stop being private)
  note: the landing and sign-in pages (Google and email) are deleted. Production will need the Anonymous provider enabled in Firebase
2026-12-17 finding: `apps/server/test/recording.test.ts` "joins chunks into one seekable file" fails on main (404, "local storage has no presigned links"), so `npm run check` is red before any change
2026-12-17 finding: correction to the note above: the recording test failure was caused by Saaz's local stand-in storage files, not by main. Fixed locally; the test passes
  why: the stand-in wrongly defined `presignedUrl` on local storage. main's only known problem is still the missing `apps/server/src/storage/` files
2026-12-17 finding: both systems are in use at once: Claude sessions still write `context/decisions/` and `context/status/` as well as this feed
  why: AGENTS.md still tells sessions to follow the save steps in `context/README.md`. Needs resolving when Aditya agrees to switch
2026-12-17 decision: `ctx` is now the only context system. The `context/` folder, its check script, the CI step and the /context-save and /context-merge commands are removed from main
  why: sessions were writing to both systems. Saaz chose to switch now instead of waiting for Aditya to see it first
  note: the old pages live on in `state/` here. Status files are gone: use `working-on` notes. Git history keeps everything
2026-12-17 decision: AGENTS.md now says to work on main unless asked for a branch, check before pushing, and ask before pushing or deploying
  why: sessions kept creating branches and offering PRs that Saaz did not want. Replaces Aditya's "work on a branch and open a PR"; Aditya, say if you disagree
2026-12-17 finding: the no-sign-in change (anonymous guest per browser) is merged to main with this switch; branch guest-access no longer exists
2026-12-17 finding: sessions of the same person do not hear each other's notes, because the sync skips your own feed file
  why: found when two of Saaz's chats shared one folder and one switched the branch under the other
2026-12-17 finding: `state/prompts/build.md` still pointed at the removed `context/` folder in four places; now points at `.ctx/`
2026-12-18 finding: restarting the sign-in emulator wipes its users, so a browser that remembered a guest got stuck on "Couldn't reach the server". `apps/web/src/lib/auth.tsx` now signs out a guest whose token can't refresh and starts a new one (uncommitted on Saaz's main)
  note: the old guest's interviews stay in MongoDB but are unreachable. Persisting emulator users (`--import` / `--export-on-exit`) would keep local history across restarts; not done
2026-12-18 decision: the free-beta cap is removed: no 3-interviews-per-person limit, no site-wide daily limit, no refunds, no team allow-list (uncommitted on Saaz's main)
  why: Saaz wants to strip the app down and rebuild it from first principles; the cap is not part of what the product is
  note: `GET /api/usage` became `GET /api/settings` (interview length, voice available). `services/usage.ts`, `models/usage.ts` and `UsageBanner` are deleted. With no sign-in and no cap, nothing bounds LLM spend, so a limit must come back before any public deploy
2026-12-18 working-on: Saaz is rethinking the product from first principles with Claude; expect more removals before rebuilding
2026-12-18 decision: Saaz confirmed the goal everything is now measured against: help someone get better at technical interviews by doing a realistic one on demand, then showing them specifically what to work on
  note: five parts. (1) feels like a real interview, (2) the interviewer sees your code and test runs, (3) it helps without solving it for you, (4) feedback is tied to specific moments and says so when there is no evidence, (5) one click to start, no account. Anything that serves none of these is a candidate for removal
2026-12-18 finding: the interviewer's two-part design (talker plus a director passing private notes) was ported from old Bridge's companion, whose job was the opposite of ours: observe a candidate building with their own AI for up to 4 hours, ask about their reasoning, and never help
  why it matters: our interviewer has to lead a 40-minute conversation (present, clarify, hint, pace, close). The mechanism fits an observer; whether it fits a leader is the open design question Saaz is working through
2026-12-18 decision: voice is on locally: this app has its own private ElevenLabs agent ("Practice interviewer", agent_7701ma5cwr58e9z8128s32np17sb) with a request_hint client tool, created by `npm run setup:voice`
  why: Saaz wants ElevenLabs in place while rethinking how one interview works, since voice changes the core loop
  note: the API key is the one from old Bridge's account, copied into the git-ignored `apps/server/.env` on Saaz's machine; old Bridge's own agent is not used. Voice usage bills that account. Aditya needs the same two values in his own `.env` to get voice
2026-12-18 finding: a live voice interview is still untested: token minting works, but the in-app browser blocks the microphone, so it has to be tried in a normal browser
2026-12-18 finding: old Bridge captures a numbered stream of events sent straight to the server (each AI-assistant step, file snapshots, screen frames, focus/copy/paste) and derives a timeline, episodes and a budgeted context bundle from it; this app captures only the latest whole file plus periodic snapshots, relayed through the browser to the voice agent and the server separately
  why it matters: ideas worth weighing for the redesign are the ordered event stream, the server as the single source of truth that the agent pulls from, and labelling who did what. The assistant-hook and screen-analysis machinery does not apply, since candidates here type in our own editor
2026-12-18 leaning: replace the talker-plus-director design with one interviewer on the server that reads one central interview record (problem, speech, editor activity, test runs). Saaz raised centralising context the way old Bridge did; Claude proposed going further and using ElevenLabs' custom LLM option so ElevenLabs only listens and speaks and our server supplies every reply
  why: a real interviewer is one mind; today the voice agent, the director and the browser each hold a different, differently-timed copy
  open: reply latency through our server, needing a public URL in development (ElevenLabs calls us), and how the interviewer speaks up unprompted. Not decided, nothing built
2026-12-18 leaning: keep the full ElevenLabs agent as the one interviewer (its own hosted model, set to a strong one) and centralise context on our server, which the agent pulls from by tool and gets pushed updates from. Replaces the earlier leaning toward our server writing every reply (custom LLM)
  why: Saaz does not want to lose what the voice platform does well; and ElevenLabs hosts Claude Sonnet 5.5 and Opus 5.5 for agents (checked on our agent), so "we pick the model" no longer needs a custom LLM
  rejected: custom LLM as the first choice (raised by Claude): puts our server in the reply path for little gain. Still open: whether a separate director is needed at all, or only event triggers
2026-12-18 decision: the interview redesign is between two shapes only: B (ElevenLabs agent thinks with its own hosted model and reads a central record on our server) and C (ElevenLabs only listens and speaks; our server writes every reply)
  why: Saaz narrowed it; both centralise context on the server, which is the agreed core
  rejected: keeping today's talker-plus-director relay, building our own voice pipeline, and a speech-to-speech model
2026-12-18 decision: build both voice designs side by side and pick by trying them; the start screen has a switch ("B: the voice agent thinks" / "C: our server thinks"). Details in `state/architecture.md`, section "Two voice designs under test"
  why: Saaz wants to compare them in real spoken interviews rather than argue it on paper
  note: all on `main`, uncommitted. `npm run check` passes (110 server tests). Neither design has been tried in a spoken interview yet
2026-12-18 finding: the voice agent had been running on ElevenLabs' default small model (deepseek-v41-flash), not a model we chose, and it took a turn by itself after 7 seconds of silence. `setup-voice.ts` now sets claude-sonnet-5-5 and a 30 second wait
2026-12-18 finding: for design C, the server's own part of a reply (Sonnet 5.5, low effort, real prompt and code) started in about 0.8 to 2.0 seconds over three tries (`apps/server/scripts/time-replies.ts`). ElevenLabs' listening and speaking time comes on top
2026-12-18 ask: (for Saaz) design C can't be tried until a public tunnel to port 4010 is running and `setup:voice` has been run with its address; Claude's attempt to start ngrok was blocked by the permission check
2026-12-18 working-on: the two voice designs and the cap removal are pushed on branch `voice-designs` (commit c8d32e2), not on `main`. The local checkout is on that branch
2026-12-18 finding: design C still can't be tried. The ngrok account allows one tunnel at a time and one is already running on this Mac for another project (port 8765), so a second for port 4010 was refused
2026-12-18 finding: design C now runs end to end locally. Agent "Practice interviewer (server replies)" (agent_6401ma5fqy7xfa7b2pw3kzep8xrw) calls our reply route through an ngrok tunnel to port 4010. A test reply through the tunnel read code saved a moment earlier and took 2.3 s in all. Supersedes the earlier note that C couldn't be tried
  note: the tunnel must be running (`ngrok http 4010`) for C to work; Saaz's ngrok account gives one fixed address, so the agent doesn't need re-pointing. Still untested: a spoken interview in either design
2026-12-19 decision: the two voice designs are called "Agent-led" (the ElevenLabs agent thinks; engine `agent`) and "Server-led" (our server thinks; engine `server`), no longer B and C
  why: Saaz asked for names that describe them; older notes that say B and C mean these two
2026-12-19 decision: notes get a `next` kind: the newest `next` note is what that person plans to do next (rule added to README.md)
  why: reading the feed as Aditya would, Claude could tell what Saaz had decided and built but not what he planned to do next. Raised by Claude after Saaz asked
2026-12-19 decision: each person gets a `now/<name>.md` page (working on, next, open questions, open asks, where the code is), rewritten in place and read first; the feed stays the append-only log
  why: reading the feed as Aditya would, the current picture took 50 notes to reconstruct. Raised by Claude, agreed by Saaz
2026-12-19 decision: a note that changes an earlier one carries a `replaces:` line
  why: replaced leanings and cancelled asks still read as current
2026-12-19 decision: a person's chats now hear each other: the sync shows notes written by your own other sessions
  why: two of Saaz's chats worked blind to each other
2026-12-19 finding: bug fixed in scripts/ctx.sh: notes that arrived during the end-of-turn sync were marked as seen without ever being shown
  replaces: nothing; applies once the new scripts/ctx.sh is on the branch a session runs from
2026-12-19 decision: design documents and reports made as artifacts are also saved as source files in `docs/` here, listed in `docs/index.md`
  why: Saaz makes many design-document artifacts; an artifact link is private to its owner, so the other person's AI cannot open it. A file on this branch it can read. Raised by Saaz
2026-12-19 finding: a full report on how this notes system works is at `docs/shared-notes-system.html`
2026-12-19 finding: the first spoken try was silent because both ElevenLabs agents had "audio" missing from the events they send the browser (a mistake in `setup-voice.ts` when the speech-start signal was added). Fixed in the script and on both agents; not yet confirmed by ear
2026-12-19 decision: the start screen no longer lists the seven timed phases; it has one sentence on the shape of the interview
  why: the two voice designs don't enforce phases, so the timetable promised something that doesn't happen. Raised by Saaz
2026-12-19 decision: everyone's first interview uses a warm-up problem, "Largest Number" (return the largest value in a list), whatever difficulty they picked; after that problems follow the chosen difficulty as before
  why: Saaz wants a trivial first question so a first try is about the interviewer, not the problem
  note: the start screen still shows the chosen difficulty (for example "Medium") for that first interview. Local on `voice-designs`, not pushed yet
2026-12-19 decision: a voice interview no longer shows the running transcript on screen; it is still saved and used for the report. Text chat is unchanged
  why: Saaz asked for it removed

2026-12-20 decision: the interviewer no longer opens with "tell me about yourself"; it greets, points at the problem and asks how the candidate understands it
  why: Saaz wants to get straight to the problem when testing

2026-12-20 finding: first spoken interviews in both voice designs worked and Saaz finds them hard to tell apart (Agent-led on Largest Number, 11 min; Server-led on Pair Sum, 30 min). The data does not separate them either: different problems and lengths, one run each
  why: Server-led first words were mostly 0.5 to 1.3 s (worst 2.3 s); both read the code correctly by line number. Agent-led spoke one near-duplicate reply when a nudge landed right after its answer, and the "hidden tests passed" nudge fired 5 times. Server-led call dropped and reconnected twice (one was a dev-server restart, one unexplained)

2026-12-20 finding: the interviewer invents follow-up variants, asks the candidate to code them, then judges the code against the original problem; the tests, the failed-run nudge and the report only know the original
  why: in the Server-led run it said "write the all-pairs one now", then "the tests are for the original problem, which is the version we're actually being graded on", then called the result wasteful; the report docked it too. The prompt line "If they finish early, go deeper" and the 40-minute budget push it to fill time

2026-12-20 leaning: fix follow-ups with authored multi-part problems (each part has its own statement and tests, unlocked when the previous part passes) plus a rule that invented what-ifs are talked through, not coded over the passing solution; let interviews end early
  why: proposed by the AI after Saaz raised dynamic or multi-part problems; not yet agreed

2026-12-20 finding: both designs often ask two questions in one turn; Saaz asked "what was the other question?" three times across the two runs

2026-12-20 leaning: follow-ups should be made live for each student (statement and tests generated during the interview, chosen from what the student just showed), not authored in advance
  why: Saaz's point: the product is a tool to help students, so the follow-up should target what this student needs; authored parts cannot do that. The AI agreed, on condition that test answers come from running a generated reference solution and a second independent solution must agree, falling back to a talk-only follow-up when they do not
  replaces: 2026-12-20 leaning: fix follow-ups with authored multi-part problems

2026-12-20 leaning: follow-ups as a small authored menu per problem (about three: reinforce the same idea, stretch, edge case), with the choice made live from how the student did; no live generation for now
  why: Saaz doubted live generation adds much over a prepared part 2. Listing the signals we actually have (help needed to reach the idea, edge cases raised or not, failed runs, complexity answer) gives only about three distinct choices, so the value is in choosing, not in generating
  replaces: 2026-12-20 leaning: follow-ups should be made live for each student

2026-12-20 leaning: one prepared, harder part 2 per problem, the same for every student; adapting to the student happens through how much help the interviewer gives and through the report's recommended next problem, not by swapping the follow-up
  why: Saaz's point: a student who did badly should still get a go at the real harder follow-up. The AI agreed after scrutiny: sorting a student from one noisy interview is unreliable (the interviewer hints quickly, which inflates "needed help"), real interviews do not ease off, and an easier same-idea problem fits better as the next session
  replaces: 2026-12-20 leaning: follow-ups as a small authored menu per problem

2026-12-20 decision: problems become multi-part: each problem has prepared, harder follow-up parts (two or more), the same for every student; follow-ups the interviewer invents are talk-only; interviews may end early
  why: Saaz agreed after weighing live generation and a per-student menu; prepared parts have correct tests and every student gets a go at the real harder follow-up
  rejected: live-generated follow-ups (wrong-test risk, little gain at 11 problems); three follow-ups per problem picked per student (sorting from one interview is unreliable). Both raised by the AI or Saaz in discussion
  replaces: 2026-12-20 leaning: one prepared, harder part 2 per problem

2026-12-20 decision: the interviewer moves to the next part itself, by voice, with no button and without asking the student whether they want it; the screen switches at the same moment
  why: Saaz: a real interviewer just moves on, and a button breaks the flow. The "Finish interview" button already lets a student stop
  rejected: a "Start part 2" button and a spoken "want another part or stop?" (both proposed by the AI)

2026-12-20 working-on: a landing page for the product; research phase first, style not yet picked (third chat, separate from the voice designs and the notes system)

2026-12-20 finding: landing page research is in docs/landing-page-vibes/ (six directions with mocks and screenshots of 20 sites). Interview-prep sites are either generic SaaS (Hello Interview, NeetCode, Aced, Yoodli) or polished pages that sell cheating (Final Round AI, Cluely); none shows a voice interview on the first screen

2026-12-20 leaning: the AI recommends warm paper (cream, serif headline) with engineer details (mono labels, timestamps) and a non-orange accent, with plain white as runner-up; Saaz has not chosen
  why: matches the app's existing light warm look and "practice, not proctoring"; Final Round AI already uses cream with orange, so the accent must differ

2026-12-20 finding: multi-part problems are built on branch `voice-designs`, not yet committed. All 11 problems have a prepared part 2 (the warm-up has 3 parts); the interviewer moves on by voice (Agent-led: `next_part` tool; Server-led: `[[next_part]]` marker) and the screen switches with it. How it works is in state/architecture.md and docs/two-voice-designs.html
  why: checks and 145 tests pass and the screen switch was tried by hand, but no spoken interview has used it yet

2026-12-20 decision: once part 1 passes and a later part is reached, an unfinished later part does not lower the correctness score; the feedback says how far they got
  why: follow-ups are extra reach, and a student who gets further should not score lower than one who stopped
  rejected: scoring the final part's tests alone (the AI's first version would have given 1/5 for reaching part 3)

2026-12-20 next: Saaz tries a spoken interview in each design to see whether the interviewer moves to part 2 at the right moment
  replaces: 2026-12-20 next: build multi-part problems


2026-12-20 leaning: build the landing page by adapting the look of the existing bridge-jobs.com site (warm off-white, Inter display type, uppercase mono nav, dark pill buttons, product hero with a timestamped evidence card), retargeted at candidates; Saaz raised it, the AI agrees, Saaz has not confirmed
  why: it is already the warm-plus-plain mix the research recommended, does not look AI-generated, and keeps one brand across the hiring and practice products. The site is built in Framer, so the look is rebuilt in the React app, not copied
  replaces: 2026-12-20 leaning: the AI recommends warm paper

2026-12-20 finding: three landing screens are in docs/landing-page-screens/ (1 Bridge site adapted, 2 warmer serif, 3 quieter white); Saaz narrowed the choice to warm paper or quiet white and will react to these

2026-12-20 decision: the landing page will be made in Framer by copying the existing bridge-jobs.com site and adapting it for candidates, not built in the React app
  why: Saaz's idea; it gives the exact existing look with no rebuild and keeps marketing edits out of app deploys. The AI agreed
  rejected: rebuilding the Bridge look in apps/web (the AI's earlier plan; more work for the same result)
  replaces: 2026-12-20 leaning: build the landing page by adapting the look

2026-12-20 leaning: the Framer copy replaces the current site on bridge-jobs.com once it is ready (work in a duplicate, then swap the domain), since Saaz describes the practice interviewer as a pivot; the "For employers" link is dropped. Not yet confirmed by Saaz
  why: one site and one plan; a page under the old homepage or two live sites would keep selling the hiring product
  open: whether any employer conversations are live; if so keep the hiring pitch as one /hiring page

2026-12-20 decision: the hiring pitch is dropped; the adapted Framer copy replaces the current bridge-jobs.com site, with no employer page or link kept
  why: Saaz: the practice interviewer is a pivot away from the hiring product
  replaces: 2026-12-20 leaning: the Framer copy replaces the current site
2026-12-20 finding: Saaz says LeetCode told them using its problems is fine, so ideas for linking the interviewer to LeetCode need not avoid fetching problem text. What exactly was agreed (in writing or not, storing text or only showing it) is not recorded here
  why: it makes "paste a LeetCode link, we load that problem into our interview" possible, which the AI had ruled out on copyright grounds
2026-12-20 leaning: the AI's order for LeetCode tie-ins is (1) paste a link or number and interview on that exact problem in our app, (2) "grill me on what I just solved" talk-only, (3) browser extension on leetcode.com, (4) import solved history by username. Saaz has not chosen
2026-12-20 leaning: Saaz likes the browser extension on leetcode.com most, and thinks hidden tests and follow-up parts for LeetCode problems can be generated by us. Not yet a plan to build
  why: people practise on the real site; generating tests and follow-ups keeps the multi-part interview for any problem
  replaces: 2026-12-20 leaning: the AI's order for LeetCode tie-ins
2026-12-20 finding: the AI's sketch for it: one import step turns a LeetCode problem into the same shape as our own (`PartDef`), generated once per problem, checked against LeetCode's example answers and saved so everyone gets the same tests and follow-ups; the extension is then a side panel that reads the problem and editor from the page and sends the same events the web app sends. Needs `solve` to become stored code run in the sandbox, since today it is a TypeScript function

2026-12-20 decision: `voice-designs` is merged into `main` and pushed (336b0fa), before the spoken part switch has been tried
  why: no conflicts, the merged files equal the tested branch, nothing is deployed and nobody else had touched `main`; keeping the branch apart only added distance

2026-12-20 ask: Aditya, after pulling `main`: voice needs your own `apps/server/.env` values. Agent-led: `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID`. Server-led also: `VOICE_LLM_SECRET`, `ELEVENLABS_SERVER_AGENT_ID` and a public tunnel to port 4010. Without them the app falls back to text chat


2026-12-20 finding: the AI edited the Framer copy ("Bridge Landing (copy)") directly in the browser; nothing is published. Ten code components now show the practice interview instead of the hiring product (Hero, Custom, Envi, Timeline, Communication, AI_Usage, Research, Iteration, Submission, Problem2), and the Home page text is rewritten for the hero, the "Solving it alone isn't the interview" section, How it works (three cards) and the signals section heading and captions
  why: Saaz asked the AI to adapt the components itself
  still old on Home: the nav labels and "Book a demo" in the nav, the closing "Hiring engineers for the AI era" banner, the five tab labels in the signals section (AI Usage, Research, Submission are set per variant, 15 variants), and the grey second half of the headline was lost. /challenge and /notes pages not looked at
2026-12-20 finding: the full proposal for the LeetCode extension and problem import is in docs/leetcode-extension.html. Nothing is built. Suggested order: stored problems, importer with six sandbox checks, a "paste a LeetCode link" box in the web app, then the extension (part 1 judged by LeetCode, later parts by our sandbox)
  why: Saaz asked for the design written out in full; the first three steps need no extension and carry most of the quality risk
  open: six decisions are listed in the document, the first being what exactly LeetCode agreed to; seven technical points are untested (reading LeetCode's editor and verdicts, microphone and sign-in inside a side panel)

2026-12-20 finding: the Framer copy "Bridge Landing (copy)" no longer carries the hiring wording on Home; an AI edited it directly and nothing is published
  why: Saaz said "Carry on" after the first pass. Nav: SIGNALS is now FEEDBACK and BOOK A DEMO is "Start an interview". Closing banner: "Say your next answer out loud first." with "Start an interview". Tab labels: Hints, Communication, Approach, Testing, Solution. Headline second half is grey again
  open: both "Start an interview" buttons (nav and banner) still link to the old Calendly page and the hero button has no link, because the app has no public address yet; the SHORTS nav button, the demo video, the Bridge logo block and the /challenge and /notes pages are untouched; phone and tablet were only looked at zoomed out; the Hero mock's code lines lack indentation

2026-12-22 leaning: give the interviewer two on-screen actions: write an example on a shared board next to the code, and highlight lines of the student's code with a short note that is not part of the file. Nothing is built
  why: in Saaz's balanced-brackets interview (Server-led) the voice garbled the string "{[]}", then read it out as "curly open, square open..." twice; Saaz found it hard to follow and typed brackets into the code editor to keep track, which broke the final run with a syntax error
  rejected: the interviewer typing comments into the student's code file (an AI raised the objection: it collides with the student's typing and changes the code that gets run and judged)

2026-12-22 decision: the landing page is built in the app, not Framer: `/` is now the landing page and the old start screen (mode cards, your interviews) moved to `/practice`
  why: Saaz asked an AI to critique the adapted Framer copy; it was shaped like a sales pitch to employers, everything on it was a hand-made mock, and its Start button would jump to another site. In the app the page uses the real report cards and Start opens an interview in one click (coding, medium, Python)
  rejected: keeping the Framer copy and cutting it down (an AI offered it; mocks stay fake, two sites)
  replaces: 2026-12-20 decision: Saaz will make the landing page in Framer
2026-12-22 finding: landing page code is uncommitted on the `voice-designs` checkout next to another chat's board work: new `apps/web/src/pages/Landing.tsx`, `components/interview/ScoreCard.tsx` (moved out of Finished.tsx), `e2e/landing.spec.ts`; in-app links and e2e helpers now point to `/practice`
  open: no audio sample of the interviewer on the page yet; the example report is an invented Pair Sum interview; e2e not run here (Playwright's browser is not installed on Saaz's Mac); the Framer copy is left as is, unpublished

2026-12-22 finding: the board is built in both voice designs, not committed. The interviewer writes examples on a panel beside the code (Agent-led: tool `show_on_board`; Server-led: `[[board]]…[[/board]]` at the start of a reply), and the candidate has notes under it that the interviewer can read. See "The board" in state/architecture.md
  why: Saaz said "Build the board" after the balanced-brackets interview where spoken brackets were hard to follow
  checked: server tests (150 pass, 5 new), type checks, and by hand in the browser with the write made through the API. Not checked: a spoken interview, so whether either interviewer actually chooses to use the board is unknown
  not built: highlighting lines of the candidate's code, and marking or stepping a position in a board example
  replaces: 2026-12-22 leaning: give the interviewer two on-screen
2026-12-22 finding: another of Saaz's chats is adding a landing page in the same checkout (apps/web/src/pages/Landing.tsx, App.tsx, AppShell.tsx, index.html, e2e). `npm run lint` fails on Landing.tsx line 54 (setState in an effect), so `npm run check` does not pass until that chat fixes it
  why: seen while checking the board; those files were left alone

2026-12-22 leaning: Saaz likes the Framer landing page better than the one built in the app, after seeing both; which one ships is not decided
  why: Saaz said "acc i like the framer one better" and asked for a critique of it. An AI then viewed it in Framer's preview and agreed its hero is stronger than the app page's
  open: the app page at `/` is still in the working tree, uncommitted. Main faults found in the Framer page: the comparison table shows 0-100 interview scores the product does not give, "free, no sign-in" is never stated, the old hiring demo video and SHORTS/NOTES links remain, and Start buttons still go to Calendly

2026-12-22 decision: the landing page stays the Framer copy; its section order is kept and individual components get fixed, starting with a rethink of the hero
  why: Saaz said the overall structure is good and only some components need fixing. The hero's coloured boxes (Problem, Your code, Interviewer, Test runs) were drawn for the old product's screen detection, which this product does not have
  replaces: 2026-12-22 decision: the landing page is built in the app, not Framer

2026-12-22 finding: docs/two-voice-designs.html now has a section on the board (why, how each design writes to it, what the server does with a write, what is and isn't checked), and the artifact is republished
  why: Saaz asked for the artifact to be updated after the board was built

2026-12-22 finding: the Framer copy's hero component (Hero.tsx) is rewritten as a 15-second loop and saved, unpublished: you type lines 6-8 of merge_slots, the interviewer's caption asks about line 7, you fix `<` to `<=`, three tests pass, and a report card citing 12:44 fills in
  why: Saaz picked "captions over code" from four sketches and said "Build A as a loop". The old coloured region boxes and the minute-by-minute bar are gone
  checked: desktop width in Framer's preview, three points in the loop. Not checked: tablet and phone widths, whether the waveform bars visibly move

2026-12-22 decision: spoken interviews have no hint button, hint tool or hint count. The interviewer has the three prepared hints for the current part in its private notes and decides itself when to help. Built, not committed
  why: Saaz: "we shouldnt have an ask hint button, it should just be integrated into the model... doesnt need to have a seperate mechanism"
  cost: feedback has no "hint N given" entries for spoken interviews; the feedback writer reads the help from the interviewer's lines. In Agent-led the hints are now in instructions that pass through the browser
  left: text chat still has its Hint button and the `/hints` route (it runs on the old design). Not checked in a spoken interview

2026-12-22 finding: the board, model-given hints and the part switch all worked with the real models in scripted interviews, one per design (typed candidate turns on Pair Sum; no microphone). Server-led spoke first words in 0.5 to 1.1 s, about 1.5 s when a reply starts with board text or switches parts
  fixed while testing: Agent-led repeated itself around the board tool call (now told to call the tool first and speak once); a blank line spoken before board text; the old example left on the board after a part switch (the switch now clears it)
  still open: Server-led put two questions in one turn once in ten replies; both read short number lists aloud unless asked for an example; nothing here was heard by ear, so timing of board against voice is unknown
  how: scripts are in the session scratchpad only, not in the repo. The Agent-led one talks to the real ElevenLabs agent over its websocket with typed messages and answers its tools from the local server

2026-12-22 finding: first spoken interview with the board and model-given hints (Server-led, Largest Number, 12.5 min, reached part 3). Saaz: "it actually went really well". The interviewer used the board twice without being asked, and both part switches came at the right moment
  problems seen: it once questioned correct code ("what will it return as written right now?") right after the candidate finished typing, probably from a copy about a second old; one confusing question ("the second value"); it named the slice on line 4 instead of asking; the report said "time ran out" when the candidate ended early
  not tried: Agent-led by voice with the board

2026-12-22 leaning: room layout. Saaz wants the call to join by itself on Start and the "Join the call" panel gone; the board felt slightly small. AI recommends moving the board under the problem in the left column and shrinking test results to a one-line bar that expands. Not decided, not built

2026-12-22 decision: room layout B. The call joins by itself when the room opens; its status and Mute are in the top bar; the board is under the problem on the left; test results are a one-line bar under the code that opens when a run fails. Built, not committed, not tried by voice
  why: Saaz: the board was slightly small and the "Join the call" panel was wasted space
  rejected: board in its own right-hand column (AI's option; code too narrow on a laptop); only swapping board and test sizes (AI's option; board still short)
  replaces: 2026-12-22 leaning: room layout

2026-12-22 finding: why the interviewer questioned correct code: the candidate said "return largest" while still typing it, and the reply was written from code still ending in the starter's `pass`. Fixed: the browser saves every 0.4 s while code changes, and a Server-led reply waits for a 0.9 s gap in saves (2 s at most). Also fixed: feedback is told how the interview ended; two wording rules for the interviewer (name the thing in full; open question before pointing at a line). Agent-led has no such wait: it relies on the new instruction and on look_at_work
2026-12-22 leaning: decide whether to keep the optional screen and voice recording (the "Record my screen and voice for replay" tick on the start screen), and if kept, how it should work. Not decided, nothing changed in code
  why: Saaz raised it as the next thing to settle; no reason given yet
2026-12-22 ask: Aditya, Saaz suggests you might take the recording question: keep it or remove it, and if kept how it should work. Tentative ("maybe adi can work on this"), say if you want it
2026-12-22 finding: hero in the Framer copy no longer has the grey placeholder report card. The area under the room is now only the one-line test strip; after the tests pass, the report card slides up over the caption and test strip. Saved, unpublished, checked at desktop width in Framer's preview only
  why: Saaz: "the blank your report part is a waste of space"
2026-12-22 leaning: three options for the whole landing page shown to Saaz. A: keep every section and repair each. B: the page follows the hero's one interview by timestamp (warm-up, the question at 12:44, a hint when stuck, the report). C: short page (hero, facts row, full example report, closing banner; no how-it-works or video). AI recommends B. Not decided
2026-12-22 finding: Saaz found the option sketches "too ai generated" and reminded that the page is in Framer. A sketch of the one-interview flow was redrawn in the Framer site's own style (hero, then four timestamped moments 00:00 / 12:44 / 21:30 / 40:00 down one rule, then the closing banner). Shown in chat only; nothing built, flow not chosen yet
2026-12-22 decision: how the landing page gets made: Saaz and the AI brainstorm, the AI makes elements (code components, copy), and Saaz puts the page together in Framer himself
  why: Saaz: "we are gonna brainstorm and u help me make elements but imma do it in framer"
  rejected: the AI building the one-interview flow in the Framer copy (AI's offer; Saaz: "nah")
2026-12-22 decision: landing page structure is "the argument" with a hero you can hear: hero (about 20 seconds of a real exchange with sound and a moving transcript), then the gap (silent practice vs spoken), then three things it does (talks, watches your code, writes the report) each with its own element, then the closing banner
  why: Saaz: "I like the argument structure except the hero witht he 20 seconds sounds good as well"
  rejected: one interview by timestamp, report first, the page as the start screen (AI's options; not picked)
  left: where the hero's audio comes from (a real recording or generated voices) is not decided
  replaces: 2026-12-22 leaning: three options for the whole landing page
2026-12-22 rejected: a "Play with sound" button and audio on the landing hero (AI's idea, after Saaz liked "the hero with the 20 seconds"). Saaz, after seeing a sketch: "i dont like the idea of a play with sound button, seems unecessary". The hero stays the silent captioned loop that is already in the Framer copy; the rest of the structure (gap, three things it does, closing banner) holds
  replaces: 2026-12-22 decision: landing page structure is "the argument" with a hero you can hear (only the audio part; no audio source is needed now)
2026-12-22 decision: the gap section on the landing page shows the same attempt twice: "On your own, in silence" beside "Bridge, out loud", minute by minute. The Bridge side shows the conversation itself (interviewer's question, your answer) and the skills practised, with the report as a small mention
  why: Saaz picked the two-records idea and added: "its not just a report but its that it allows u to talk while coding which is one of the key skills, helping you like a real interview"
  rejected: six rubric areas with scores for this spot (AI's idea; may be used in the report section instead)
2026-12-22 finding: Problem2.tsx in the Framer copy was rewritten to that design (four moments 02:10, 12:44, 19:40, 33:12; hovering a row lights the same minute on both sides; it cycles by itself). It replaces the table with 0 to 100 scores. Saved, unpublished, checked at desktop width in Framer's preview only. Moments and lines are invented examples
2026-12-22 finding: hero demo card in the Framer copy made taller at Saaz's request (code text 13px on 26px lines, roomier bar and caption; about 80px taller, now roughly 465px at desktop width). Saved, unpublished, checked at desktop width only
2026-12-22 decision: voice on the landing hero is parked. If it comes back, it is a small speaker icon in the demo card's top bar playing a real interview recording, not generated voices
  why: Saaz: "Park voice for now"; no recording exists yet
2026-12-22 finding: gap card in the Framer copy simplified for quick reading at Saaz's request: three moments instead of four, one line per row on the silent side, larger text and larger skill chips; same overall height. Saved, unpublished, checked at desktop width only
2026-12-22 leaning: Saaz is fine with the landing page's clean black-and-white look being different from "very ai looking study tools". AI agrees and advises keeping it
2026-12-22 decision: the "three things it does" section keeps the three-card layout of the old "How it works" section (Saaz: "Build Layout 1")
  rejected: one wide row per thing (AI's second layout; makes the page much longer)
2026-12-22 finding: the three card components in the Framer copy were rewritten: Custom.tsx is "it talks with you" (a three-line exchange), Envi.tsx is "it watches your code" (a line lights up, then the question about it), Timeline.tsx is "it shows you what to work on" (three report lines with 1 to 5 scores, then one takeaway). Export names and the Start Delay control are unchanged. Saved, unpublished, checked at desktop width only. The section heading and the three card titles are Framer text layers and still say the old "How it works" wording; Saaz changes those
2026-12-22 finding: a clickable walkthrough of one interview was made as a try-out for the landing page (Saaz, after looking at fastlane.ai: "make an interactive walkthrough like that for our landing I just wanna see what u can cook up"). It is in docs/landing-walkthrough/: `Walkthrough.tsx` is a self-contained Framer code component, `index.html` a preview. Three steps (talk, code, report): the visitor picks one of two spoken answers, clicks the `<` on line 7 to fix it, runs the tests, and the report's scores and quotes change with what they did. Not in the Framer copy, and whether it goes on the page or where is not decided
  checked: both answers' wording, running tests before and after the fix, and the report, at desktop width and one phone width in a local preview. Not checked: inside Framer, or with the fog backdrop image and web fonts loaded (the preview had no network)
2026-12-22 leaning: the landing chat's AI clicked through the walkthrough try-out (docs/landing-walkthrough/) and recommends using it in place of the three-card "three things it does" section, since it shows the same three things (talk, code, report) and the visitor does them. Not decided by Saaz
  cost: the three card components just built would go unused; the hero, the gap card and the walkthrough all use the same line 7 "slots that touch" bug, so the page would repeat it
  found while clicking: after picking the brute-force answer, the report files "Started with comparing every pair" under Communication, which reads more like Approach
2026-12-22 finding: a whole coded landing page was made as a try-out in docs/landing-site/ (one file, `index.html`; source `Site.tsx`). Saaz, after the walkthrough alone: "no bro i meant make a whole sick interactive site like the one i snet" (fastlane.ai), in the Framer page's look. Sections: hero ("Interviews are out loud. Your practice isn't.") with a self-playing exchange on live fog; "The same 40 minutes, twice", pinned, where scrolling moves a clock through 00:00, 02:10, 12:44, 21:30, 40:00 over dusk mountains and shows silent practice beside the spoken interview; the walkthrough; a draggable shelf of the eight easy and medium problems plus Behavioral and System design marked "later"; a dark closing banner. Backdrops are drawn by a WebGL shader, so no image files
  open: this is a coded page, while the decision on record is that the page is built in Framer. Whether any of it replaces or feeds the Framer page is not decided. Start buttons link nowhere. Interview lines and scores are invented examples
  checked: every section at 1280 wide in a local preview without network (so fallback fonts). Phone width only glanced at: no sideways overflow, the pinned section is cramped
2026-12-22 finding: GitHub reconciled at Saaz's request. `main` and `voice-designs` are both at 67afec2, pushed: Aditya's storage code and merged PR #1, plus one new commit that keeps the linter out of `.ctx/` (a draft in docs/landing-walkthrough was failing `npm run check`). The in-app landing page that was uncommitted is now on its own pushed branch `app-landing` (d20d3bf), not on `main`, so `/` on `main` is the start screen again. The checkout is on `main` with nothing uncommitted. `npm run check` passed on both `main` and `app-landing`
  left: the merged remote branch `claude/project-thread-9qe6d9` still exists on GitHub; not deleted
2026-12-22 leaning: Saaz prefers the coded try-out page (docs/landing-site/) to the Framer copy: "lowk im liking this more than the framer", "I rlly do mess w this". Not yet said to replace the Framer page, so the Framer decision still stands on record until he says so
  added to the try-out at his request: eased wheel scrolling (hand-written, no library; off on touch screens and for reduced motion) and the real logo image from bridge-jobs.com in place of a drawn stand-in
  not checked: how the easing feels (the preview pane ran at about 3 frames a second) and how the logo looks (the preview had no network)
2026-12-22 decision: the coded landing page in docs/landing-site/ replaces the Framer copy as the real landing page
  why: Saaz, asked directly whether it should replace the Framer one: "Yes, replace Framer". Earlier the same hour: "lowk im liking this more than the framer"
  rejected: keeping Framer and borrowing pieces from the coded page (not what Saaz chose)
  open: where it lives (a route in the app, or its own static site) and when; Start buttons link nowhere; worth carrying over from Framer per the AI: the fog photo behind the hero, the report card with one takeaway, Aileron for subheads, a second example so line 7 is not shown three times
  replaces: 2026-12-22 decision: the landing page stays the Framer copy
  replaces: 2026-12-22 decision: how the landing page gets made: Saaz and the AI brainstorm
2026-12-22 decision: the landing page lives in the app at `/`, not on its own static site; the start screen (mode cards, your interviews) is at `/practice`
  why: Saaz: "Move it into the app". Start then opens a real interview in one click on the same address
  rejected: a separate static site (AI listed it; Start would jump to a second address)
2026-12-22 finding: the landing page is in the app, uncommitted on `main`: `apps/web/src/pages/landing/` (Landing.tsx, Walkthrough.tsx, code.tsx, useStart.ts), route and link changes in App.tsx, AppShell.tsx, Interview.tsx, Finished.tsx, fonts and title in index.html, e2e helpers now open `/practice`, new e2e/landing.spec.ts. Every Start button creates a coding, medium, first-language interview. `npm run check` passes
  checked: in the running app at 1280 wide: the page, a Start click reaching the interview setup screen, and `/practice`
  not checked: e2e (not run), phone widths in the app, how the eased scrolling feels
  open: the logo image still loads from the old Framer site's address and should become a file in `apps/web/public`; the shelf's cards are not clickable; interview lines on the page are invented examples; the app's own header still says "Bridge Interviewer" in the old style
  for Aditya: anything that linked to `/` expecting the mode cards should link to `/practice`
2026-12-22 finding: the landing page at `/` and the move of the start screen to `/practice` are committed on `main` as 4277c3c, not pushed (Saaz: "Commit to main"). `npm run check` passed before the commit; e2e was not run
  for Aditya: after it is pushed, pull `main`; `/` is the landing page and the mode cards are at `/practice`
2026-12-22 finding: the landing page at `/` was rebuilt as full-screen scenes, uncommitted on `main` (only `apps/web/src/pages/landing/Landing.tsx` changed). Saaz: the first version looked "almost like a long pdf", everything a panel on a white page; he asked for the 40 minutes section full screen and more effects like fastlane.ai
  what changed: the hero is pinned for a screen and scrolling lifts the demo card to the middle while fog rises over the headline; the nav gathers into a floating pill; a large statement darkens word by word as it scrolls; the 40 minutes section opens from a rounded inset to the full screen with a much larger clock; the walkthrough sits on a full-width sheet of lilac fog that slides over the mountains; the problems shelf and the closing are one dark section, with cards that tilt and catch light under the pointer
  checked: every scene at 1280 wide in the running app; `npm run check` passed before the last one-line phone fix, lint and types after it. Phone width: hero and clock scene looked at once, no sideways overflow
  not checked: e2e; the feel of the eased scrolling and pinned scenes at full frame rate (the preview pane runs slowly)
  open: the statement's wording ("You can solve it alone at your desk...") is the AI's draft; the structure changes Saaz and the AI discussed (a report section, a second example, a facts row) are not built
2026-12-22 finding: the full-screen rebuild of the landing page is committed on `main` as 2efdc9a, not pushed (Saaz: "Commit to main"). The earlier landing commit 4277c3c is already on GitHub; this chat did not push it
2026-12-22 finding: the landing page's problem shelf is replaced by a ring of cards that spins around the heading, copied in feel from fastlane.ai's "1,000+ formats" section. Uncommitted on `main` (`Landing.tsx` only). Saaz asked to see it
  what it is: 23 cards, every title a real problem or prepared follow-up part from `apps/server/src/problems`; turns slowly by itself, faster while the page scrolls, and can be dragged round. The "Behavioral" and "System design" later cards are gone from the page
  checked: 1280 wide and phone width in the running app, drag spins it, `npm run check` passed
  not checked: how smooth it is at full frame rate
2026-12-22 leaning: Saaz thinks the "same 40 minutes, twice" section "looks cool but doesnt really convey anything important"; he likes the closing section. Nothing decided about removing or replacing it. The AI's review of the page's argument: it shows the gap is real but nothing on the page is a real session, so it does not prove the interviewer is good
2026-12-22 finding: the landing page now ends in one pinned finale, uncommitted on `main` (`Landing.tsx` only). Saaz asked for fastlane.ai's ring as it really is: upright cards, the scroll effect, and a fade into the outro
  replaces: 2026-12-22 finding: the landing page's problem shelf is replaced by a ring
  what it is: 46 upright cards (the 23 real problems and follow-ups, each twice) stand in a ring round the heading. Scrolling drops the view into the ring, the cards turn to face you and split into a two-row curved wall, then the wall fades into the closing line and swirl, which are now part of the same pinned screen. Drag still spins it
  checked: each stage at 1280 wide, ring and wall at phone width, `npm run check` passed
  not checked: smoothness at full frame rate; e2e
2026-12-22 finding: landing page finale reworked after Saaz's feedback, uncommitted on `main` (`Landing.tsx` only)
  what changed: the outro is a separate section again, under the ring (Saaz: "outro should be a sepereate section under"); cards near the edges of the wall blur, and the blur grows as you scroll until the whole wall dissolves into the outro; the cards are now dark with a hairline border and each shows the problem's real Python function name
  why the cards changed: Saaz said the pastel ones looked AI-generated and did not fit the dark ending
  checked: each stage at 1280 wide, `npm run check` passed
  not checked: phone width after this change, smoothness at full frame rate, e2e
2026-12-22 decision: the landing page's problems heading is "The kind of problems you practise on LeetCode. Written for talking through." Uncommitted on `main`
  why: Saaz wanted LeetCode named; the 23 problems shown are our own, and the import is neither built nor agreed in writing, so the page says only what is true
  rejected: "problems pulled from LeetCode" (Saaz's first wording; false today and conflicts with "problem statements are original" in state/product.md)
2026-12-22 finding: dragging the landing page's card wall now moves it with the pointer; it went the other way. Uncommitted, not re-tried in a browser
2026-12-22 finding: the landing page's ring-and-wall problems scene is committed on `main` as 327f652, not pushed (Saaz: "Commit to main"). `main` is two commits ahead of GitHub
  note: the commit landed after a run of `npm run check` in which one server test failed; the AI's command did not stop on the failure. The change touches only `apps/web/src/pages/landing/Landing.tsx`, and the full check passed on the next run
2026-12-22 finding: the server tests are flaky: across four runs of `npm run check` in a row with no server code changed, they went 2 failed, all passed, 1 failed, all passed. Which tests fail was not captured. The machine was busy (a dev server and a browser were running)
  ask-worthy: whoever next touches the server tests should catch the failing names; a timing-dependent test is the likely cause
2026-12-22 leaning: Saaz wants to rethink the landing page's messaging from the top: keep the hero and the scroll-darkening statement, replace "the same 40 minutes, twice" (looks cool, not informative) and "Now you try" (not an efficient way to make the point). Brainstorm first, nothing chosen
2026-12-22 decision: on the landing page, "the same 40 minutes, twice" is replaced by one interview exchange you read by scrolling. Uncommitted on `main` (`Landing.tsx` only)
  why: Saaz found the 40 minutes scene cool but uninformative; the page's open question after the hero is whether the interviewer is any good, and an exchange shows it. He picked this over three-moments and chatbot-comparison scenes
  what it is: the section still opens from a rounded inset to the full screen over the dusk mountains. Eight turns on Merge Slots (approach, why sort, the line 7 catch and fix, running time) appear a word at a time as you scroll, with the code beside them filling in and the fix landing; a timeline along the bottom jumps to any turn
  open: the words are written by the AI and labelled "Example exchange"; the plan is to swap in a real session's words, and add sound as a play button, once a spoken interview has been recorded. "Now you try" is still on the page and still to be replaced or cut
  checked: 1280 wide at four points, one point at phone width, timeline jump, `npm run check` passed
2026-12-22 finding: the landing page's exchange scene now has two layouts with a temporary switch in its top bar, for Saaz to compare. Uncommitted on `main` (`Landing.tsx` only)
  running (the default): all eight turns in one column that slides up as you scroll, the turn being said bright at the middle, earlier ones faded above, later ones dim below
  one at a time: the earlier version, each turn replacing the last
  checked: both at 1280 wide, running at phone width, `npm run check` passed
  open: pick one and remove the switch
2026-12-22 decision: keep the landing page's descent as a theme: fog and sky at the top, mountains in the middle, dark "underground" at the end. Saaz: "i rlly like this subtle theme its like we start in the sky mountains and then underground"
  why: it gives the page a direction; new sections should fit their place in the descent rather than bring an unrelated backdrop
2026-12-22 leaning: Saaz wants sound on the exchange scene. No recording of a real interview exists. Not yet chosen: generated voices now, or wait for a real session
2026-12-22 decision: the landing page's exchange scene has sound, played only when the visitor presses Listen. Uncommitted on `main`
  why: Saaz chose "Generate both now" over waiting for a real session or voicing only the interviewer
  what it is: eight clips in `apps/web/public/landing/exchange-1.mp3` to `-8.mp3` (652 KB in all), made with ElevenLabs (model eleven_v4; interviewer voice "Eric", candidate voice "Will"; 228 credits; flow 8N2ZENlMkSCSFPA7X4zt). Listen plays the turns in order and moves the page in time with each voice; scrolling or a key press hands control back
  kept: the scene is still labelled "Example exchange". Both voices are synthetic and the words are written by the AI, so it must not be presented as a recording of a real interview
  checked: played all eight turns through in the browser pane, words advancing in step, button returns to Listen; `npm run check` passed. The AI cannot hear the clips, so how they sound is unjudged
  open: the interviewer voice here is not the voice the app's own ElevenLabs agent uses (its voice is not recorded in the repo)
2026-12-22 decision: the exchange scene's clips play at 1.25 times speed, and its timeline is the real playing time of the exchange (0:00 to 0:28), not invented interview times. Uncommitted on `main`
  why: Saaz asked for 1.25 faster, then said the timeline's times looked random (they were made-up clock times like 02:10 and 12:44, evenly spaced)
  what it is: each turn's share of the scroll and its tick on the timeline are its clip's length at 1.25 speed plus a 0.33 s breath; the clock reads elapsed / total. Changing a clip means updating its `secs` in `TURNS` in `Landing.tsx`
  checked: played through in the browser pane; the clock stayed within a second of real time and ended at 0:28
  replaces: the scene no longer claims where in a 40-minute interview each turn falls
2026-12-22 finding: the landing page's logo and favicon are now files in the app (`apps/web/public/logo.png`, `favicon-32.png`, `favicon-192.png`, `apple-touch-icon.png`); nothing on the page loads from the Framer site any more. Uncommitted on `main`
  why: Saaz asked for a favicon and said to download the logo; the favicon is the mark on an off-white rounded square so it shows on dark tab bars
2026-12-22 decision: pressing Listen on the exchange scene no longer snaps the page to the full-screen scene. Uncommitted on `main`
  why: Saaz asked that Listen not need to make it go full screen
  what it is: if the scene is still opening up, the page stays where it is and only the words and code move with the voice; once the scene is pinned, the page position follows the voice as before so scrolling carries on from the same place
  checked: pressed Listen with the scene half on screen; the page did not move and it played to 0:28
2026-12-22 decision: the landing hero's interview card plays by itself only at the top of the page; once the visitor scrolls, the clock stops and scrolling carries the exchange on from wherever it was to the report, reached as the card settles mid-screen. Back at the top it plays by itself again. Uncommitted on `main`
  why: Saaz asked whether the timed hero animation should become a scroll animation; the AI advised keeping it timed (a first screen should move before anyone scrolls, and the exchange scene below is already scroll-driven) and offered this hand-off, which Saaz chose
  rejected: a hero driven only by scroll (AI's advice, for the reasons above)
  what it is: the card is now worked out from one time value (`heroAt` in `Landing.tsx`), driven by a clock or by scroll
  checked: in the browser pane it advanced by itself at the top, held still at each scroll position, reached the report by 62% of the hero's scroll, ran backwards on scrolling up and resumed at the top; `npm run check` passed
2026-12-22 decision: the landing page's example exchange is cut from eight turns to four (plan, answer, the line 7 catch, the fix): 15 seconds of audio and 400vh of scroll, down from 28 seconds and 620vh. Uncommitted on `main`
  why: Saaz said it was a little too long; the "why sort first" and "what does it cost" pairs were the ones a visitor loses least by
  note: clips 3, 4, 7 and 8 in `apps/web/public/landing/` are no longer played; they are still there
2026-12-22 finding: the hero's waveform and the interviewer's mark now animate all the time (Saaz asked), including while scroll holds the card
2026-12-22 leaning: Saaz says the "Now you try" section isn't speaking to him. The AI's read: it is the third showing of the same line 7 exchange and a pretend demo when the real one is a free click away, while the page never shows the report the hero promises. AI suggests replacing it with the report from the exchange just heard. Not decided
2026-12-22 leaning: for the landing page's "Now you try" slot, Saaz floated an "offers from" list (companies he and his co-founders got offers from) and wants something interactive there. AI's view: offers are worth a thin strip, not a section, and must be worded as the founders' own offers, never as users' results; for the interactive slot it suggests a report you can open, where clicking a quoted moment plays that clip. Not decided
2026-12-22 decision: the landing page has an offers strip under the hero: "Built by engineers with offers from Stripe, Amazon, Microsoft, Capital One", as plain names between two hairlines. Uncommitted on `main`
  why: Saaz asked for it; it is the page's only answer to "why trust these people"
  kept: worded as the founders' own offers, never as users' results
  open: Saaz says the companies allowed their logos; the strip uses names until he supplies the logo files. Also the hero headline is now larger (up to 84px, two lines) to use the space above the card
2026-12-22 decision: the offers line sits inside the hero, on the Start button's row and right-aligned, with the four companies' official logos in one ink colour. Uncommitted on `main`
  why: Saaz said the strip under the hero looked forced and random, and asked for the official logos; he says the companies allowed their use
  rejected: a separate strip between the hero and the statement (Saaz: terrible, doesn't fit the site)
  what it is: logo files in `apps/web/public/landing/logos/`, fetched from each company's own site (Stripe's brand kit, Amazon's and Capital One's site headers, Microsoft's sign-in CDN); shown as silhouettes via a CSS filter, files unaltered
  replaces: 2026-12-22 decision: the landing page has an offers strip under the hero
2026-12-22 decision: the landing page's "Now you try" walkthrough is replaced by a feedback scene: "Then it tells you what to work on." The visitor picks one of three weak spots (goes quiet while coding, freezes when stuck, can't explain why it works) and sees what the interviewer says in that moment and the line it becomes in the report. Uncommitted on `main`
  why: Saaz said "Now you try" wasn't speaking to him; it was a third showing of the line 7 exchange and a pretend demo beside a free real one, and the page never showed the report the hero promises. He chose this from six ideas
  rejected: a before-and-after of two reports (AI ruled it out: no real progress data, so it would be an invented claim); answering a real question by voice on the page (needs the mic and model calls with no spending limit)
  kept: the three cases are written by the AI and marked "Example". They use the report's real areas (Communication, Approach, Complexity) and follow the interviewer's real instructions (checks in after silence, asks what you've tried, never gives the answer)
  what it is: `Feedback` and `SPOTS` in `Landing.tsx`; nav link "Try one" is now "Feedback" (#feedback). `Walkthrough.tsx` still holds the unused walkthrough component and the shared `bw-*` styles (now exported as `BW_CSS`). `e2e/landing.spec.ts` updated to click a weak spot; not run
  replaces: 2026-12-22 leaning: Saaz says the "Now you try" section isn't speaking to him
2026-12-22 leaning: Saaz asked whether the landing page should have a price section and whether to charge from launch. AI's view: don't charge at launch and don't add a price section yet; first learn whether people come back for a second interview, and put the spending limit in. Charging needs accounts and payments, which reverses "no sign-in" and the build rule "do not build payments". Suggested instead: keep the first interview free with no sign-in, and decide a price once there are returning users. Not decided
2026-12-22 decision: no price section on the landing page and no charging at launch. The page keeps "Free." as a statement about now, without promising free forever
  why: Saaz agreed with the AI's view: the early signal for a consumer practice tool is whether people do a second interview, charging needs accounts and payments (against "no sign-in" and the build rules), and the spending limit is the natural place to charge later
  replaces: 2026-12-22 leaning: Saaz asked whether the landing page should have a price section
2026-12-22 decision: the feedback scene's report sheet is redrawn as one visual with few words: the area and a five-segment score, the interview's sound strip with the moment marked on it (flat where you were silent), the quote, and one "next time" line. Uncommitted on `main`
  why: Saaz liked the report idea but said the first version was wordy and confusing (it stacked three labelled parts: the interviewer's line, the report note and the advice)
  rejected: showing the interviewer's line and a written note per case (too much text)
2026-12-22 decision: Capital One is off the landing page's offers line; it now lists Stripe, Amazon and Microsoft
  why: Saaz doesn't think it's on the same tier as the other three
2026-12-22 finding: Saaz asked for the landing page's problems heading to say the problems come straight from companies' interview histories, "the same as real interviews". The AI stopped and asked: no such feature is in the code or the notes (the nearest is the LeetCode import, unbuilt and undecided), the 23 problems shown are original, and state/product.md says statements are not copied. Not changed yet
2026-12-22 decision: the feedback scene now has four picks, each with its own kind of evidence: Communication (sound strip with a silent stretch), Testing (the tests you ran and the one you never tried), Complexity (cost beside each line of code), Correctness (the one-line fix). Uncommitted on `main`
  why: Saaz said all the visuals being sound strips undersold it; the report draws on the recording, test runs and code, so the examples should too
  rejected: a "clean code" example (Saaz floated it; the report has no such area, its six are Understanding, Approach, Correctness, Testing, Complexity, Communication)
  replaces: the three picks (quiet, stuck, can't explain why) of earlier today; "I freeze when I'm stuck" is dropped
2026-12-22 decision: the feedback scene is back to three picks: Communication (sound), Testing (test runs), Complexity (cost per line). The Correctness pick with the one-line fix is dropped
  why: Saaz said three looks better than four; the AI dropped the one that showed the line 7 fix yet again
2026-12-22 finding: AI's review of the landing page's pitch for students and engineers preparing for interviews. Holds up: the problem (practice is silent, interviews aren't), the exchange you can hear, the report examples, one free click to start. Weak: (1) nothing answers "why not ChatGPT voice or a friend"; (2) every example is one easy-looking problem, so strong candidates may think it's beginner-level; (3) the report, the proof and the exchange are all written examples, with no real user or real session; (4) the problems wall is the weakest scene for the argument; (5) no mention of what it needs from you (a mic, 40 minutes, talking aloud to an AI). Suggested fixes in priority order: a "why not ChatGPT" line, a harder problem somewhere, one real session once recorded. Not acted on
2026-12-22 decision: the landing page's problems heading now reads "Straight from past interviews at companies and LeetCode. With the follow-ups interviewers add." Uncommitted on `main`
  why: Saaz asked for it twice; the AI flagged the conflict the first time and he repeated the instruction
  warning: this is not true of the product today. The 23 problems on the wall are original, no company-question feature exists, and the LeetCode import is unbuilt and undecided. A code comment at the heading says so. It must be made true or reworded before the page is public
  replaces: 2026-12-22 decision: the landing page's problems heading is "The kind of problems you practise on LeetCode..."
2026-12-22 decision: Saaz's answers to the AI's pitch review. Agreed: the page needs an answer to "why not ChatGPT". Wants harder problems on the wall. Rejected: replacing a written example with a real session (Saaz: stupid) and a line about what the interview asks of you (not that deep). The wall's message stays "from past LeetCodes and companies"
  open: the app has only three hard problems (all already on the wall), so "harder problems" means writing new ones or showing the existing three more; and what the wall should do beyond showing titles (AI gave five ideas, none chosen)
2026-12-22 decision: the landing page's problem cards carry a "LeetCode <number>" tag where one of ours is the same problem as a well-known one (12 of 23, e.g. Merge Bookings is 56, Rainwater Wall is 42). Uncommitted on `main`
  why: Saaz chose "tags and click to start" for the wall
  warning: the AI matched the numbers from our function names, not from an agreed list; check them. No "asked at <company>" tags, because nobody has said which company asked what
2026-12-22 finding: "click a card to start that problem" is not built. It conflicts with "a person's first interview is always the warm-up" (saaz 2026-12-19, so a first try is about the interviewer, not the problem), needs a new field on the shared start request (`packages/shared/src/session.ts`), and 12 of the 23 cards are follow-up parts that can't be started alone. Waiting on Saaz
2026-12-22 decision: every card on the landing page's problems wall now shows a company name (Amazon, Google, Meta, Stripe, Microsoft, Apple, Uber, Netflix), dealt out in a fixed shuffle, with the LeetCode number moved under the title. Uncommitted on `main`
  why: Saaz asked for random company tags "for now", to judge the design
  warning: the company names are placeholders, not facts. A code comment at `ASKED` says so. Replace with a real mapping or remove before the page is public
2026-12-22 decision: the warm-up rule is gone. A first interview now gets a problem of the chosen difficulty; "Largest Number" is an ordinary easy problem. Uncommitted on `main`
  why: Saaz said the warm-up was only for his own testing, not meant for users
  replaces: 2026-12-19 decision: everyone's first interview uses a warm-up problem
2026-12-22 decision: a start request may name a problem (`problemId` on `CreateSessionRequest`, stored as `wantedProblemId` on the session and used once at the start; it sets the difficulty too). On the landing page, clicking a card on the problems wall starts that problem; a follow-up card starts its parent. Uncommitted on `main`
  why: Saaz chose "tags and click to start" for the wall
  note for Aditya: this touches shared files (`packages/shared/src/session.ts`, the session model, `problems/index.ts`), which overlap "Store problems in the database"
2026-12-22 decision: the company names on the cards are now solid white pills (Saaz said twice they didn't pop). Still random placeholders
2026-12-22 decision: the landing page's problems wall has 32 cards (was 46), sits closer so about five large cards fill each row, and the company name is a frosted pill instead of a white one. The line above the heading reads "Thousands of problems · click one to start". Uncommitted on `main`
  why: Saaz said there were too many cards, was unsure about the white pill, and wants "thousands" because that is the plan
  warning: "thousands of problems" is a plan, not a count; the app has 11 problems and 12 follow-ups. With the heading and the company names, that makes three claims on this scene to make true or reword before the page is public
2026-12-22 decision: on the landing page's problems scene, cards on the near side of the ring fade out before the view reaches them, so scrolling into the wall no longer passes through a card. Uncommitted on `main`
  why: Saaz didn't like going through a card
2026-12-22 leaning: AI's view on the "why not ChatGPT" gap on the landing page: answer it without naming ChatGPT, by making the exchange scene say what the interviewer can see (your code as you type, your test runs) and that it scores you afterwards. No separate comparison section. Not decided by Saaz
2026-12-22 decision: the landing page answers "why not ChatGPT" without naming it: a caption under the code in the exchange scene, "It reads your code as you type. You never paste anything.", which lights up when the interviewer says "Look at line 7". No comparison section. Uncommitted on `main`
  why: Saaz agreed the gap was real and picked the caption over rewriting the statement or a three-point row
  replaces: 2026-12-22 leaning: AI's view on the "why not ChatGPT" gap
2026-12-22 decision: the exchange scene's caption now reads "It reads your code and the whiteboard as you type. You never paste anything." (Saaz asked to include the whiteboard; true of the room's board, which the interviewer writes on and whose notes it reads)
2026-12-22 decision: the exchange scene shows a small whiteboard under the code: it slides in and draws the interviewer's example (slots [1, 3] and [3, 5] meeting at 3) when it asks about line 7, and the two bars join into [1, 5] once the fix is in. The caption is back to "It reads your code as you type. You never paste anything." Hidden on phones and windows under 780 px tall. Uncommitted on `main`; Saaz asked to see it and has not yet said whether it stays
  replaces: 2026-12-22 decision: the exchange scene's caption now reads "It reads your code and the whiteboard as you type..."
2026-12-22 decision: the exchange scene's whiteboard has its own caption, "It draws the example on a whiteboard as it asks.", in the same style as the code's, and the code and board are lifted so the pair sits in the middle (Saaz said the board looked random and asked to move the visuals up). Shown only on windows over 830 px tall and 860 px wide
2026-12-22 finding: the exchange scene's whiteboard was hidden on narrow and short windows, which is why Saaz lost sight of it in the app's browser pane (496 px wide). It now shows at every width: under the code on wide screens (tighter code below 830 px tall), above the code on narrow ones. Hidden only on very short windows
  replaces: the "Shown only on windows over 830 px tall and 860 px wide" part of the 2026-12-22 whiteboard caption decision
2026-12-22 finding: AI's second review of the whole landing page (argument and look), after the feedback, wall, caption and whiteboard changes. Argument now holds from hero to close; the weak scene is the problems wall, whose three claims (from company interviews, company names on cards, "thousands") are untrue today and become checkable now that a card starts a real interview. Look: the feedback sheet is small with the bottom third of the screen empty; the statement scene is the plainest; the exchange's top bar still carries the temporary layout switch; the exchange's right side is busy (code, caption, board, caption). Not acted on
2026-12-22 decision: the landing page's exchange shows one turn at a time (the previous line small above, the current one large). The running column and the temporary layout switch are removed. Uncommitted on `main`
  why: Saaz picked it
  rejected: the running column
2026-12-22 rejected: rewriting the statement scene to carry "it asks, it doesn't answer" (AI's three wordings; Saaz said they sound AI-written). The statement stays as it is
2026-12-22 decision: the whole app now wears the landing page's look, and modes that can't be started are no longer shown. Uncommitted on `main`
  why: Saaz: "reformat the actual bridge site to fit that asethetic, and also remove the coming soon stuff"
  what changed: `apps/web/src/styles.css` holds the look (paper and ink colours, Inter headings, DM Sans text, mono labels, and the classes `label`, `panel`, `frame`, `chip`); buttons are the landing page's pills; `AppShell` has the logo, "Bridge", mono nav links and the landing fog behind the top of every page but the interview room. Restyled: `/practice`, `/history`, `/privacy`, the setup screen, the room, the report. `/practice` lists only live modes, so the Behavioral and System design "Coming soon" cards are gone; both stay `planned` in `packages/shared/src/modes` and the server still refuses them. No wording, labels or behaviour changed otherwise
  checked: each screen at about 1200 wide in the running app, including a text interview's room; `npm run check` passes
  not checked: e2e (milestone-1 spec now expects no "Coming soon"); phone width; the spoken room with the board
  for Aditya: new app screens should use those classes and the `Button`, `Card`, `Label` pieces instead of `stone-*` colours
2026-12-22 leaning: AI's view on the landing page's sky-to-ground theme: it reads at the start (fog) and end (dark) but breaks twice in the middle, where the flat white statement interrupts the sky and the feedback scene's pale lilac fog goes back up after the mountains. Suggested: make it clearer through the backdrops, not labels: tint the statement as high sky, and redraw the feedback backdrop as ground level at nightfall (the foot of the mountains, darker), so every scene is lower and darker than the one before. Not decided by Saaz
2026-12-22 decision: the landing page's backdrops now descend steadily: hero fog, the same fog thinner behind the statement (high sky), dusk mountains, then the feedback scene as ground level at nightfall (dark indigo sky, last light on a low horizon, dark ground with mist; its text is now white and its card sits on the dark), then the black wall and close. Shader mode 3 is redrawn for this; the pale lilac fog is gone. Uncommitted on `main`
  why: Saaz wants the sky-to-ground theme clearer; the AI suggested doing it through backdrops, not labels, and Saaz said build both
  replaces: 2026-12-22 leaning: AI's view on the landing page's sky-to-ground theme
2026-12-22 rejected: fog behind the landing page's statement scene (AI built it; Saaz saw a hard line where it met the hero and prefers plain white, which still reads as cloud). The statement is plain white again. The feedback scene's ground-at-nightfall backdrop stays
  replaces: the "same fog thinner behind the statement" part of the 2026-12-22 backdrop decision
2026-12-22 rejected: redrawing the landing page's feedback scene as ground level at nightfall (AI built it; Saaz: very dark and weird). The scene is back to pale lilac fog with dark text. Both backdrop changes for the sky-to-ground theme are now undone; the theme stays as subtle as it was
  replaces: 2026-12-22 decision: the landing page's backdrops now descend steadily

2026-12-23 leaning: Saaz asked to try showing the landing demo sooner. The silent hero now opens on the line 7 question and highlighted code, with the question above the editor on mobile. Shorter pinned sections and a larger Listen to demo button.
  why: let visitors see the interviewer reacting before they scroll. Saaz explicitly wants to keep the company and question-count placeholders for now. Still replace or substantiate before launch.
2026-12-23 decision: in the landing page's example exchange the interviewer now says it is drawing on the whiteboard ("Look at line 7. I'll draw it on the whiteboard. One slot ends at 3, and the next one starts at 3. What happens?"), with a new generated clip `apps/web/public/landing/exchange-9.mp3` (ElevenLabs, voice "Eric", eleven_v4, 56 credits, same flow). Clip 5 is no longer used
  why: Saaz asked for the spoken line to match the whiteboard that appears on that turn
2026-12-23 finding: everything is committed and pushed. `main` is at 6f78078 on GitHub: a6b699f (a start request may name its problem; no warm-up) and 6f78078 (landing page rework and app-wide restyle). `npm run check` passed before the push
  for Aditya: a6b699f changes shared files your "Store problems in the database" task also touches (`packages/shared/src/session.ts`, the session model, `apps/server/src/problems/index.ts`). Pull `main` before starting it

2026-12-23 leaning: Saaz describes the landing journey as cold glass from sky to mountains to underground. Trying a silent floating waveform attached to line 7 as default, with local ?hero=wave, ridge, lens, sketch and original previews. No final choice yet.
2026-12-23 decision: the landing hero's visual is now "Wave": the interviewer's question sits in its own card that breaks out of the code window, tied by a line to the line of code it is about; it turns green and shows the report line once the bug is fixed. Styles in `apps/web/src/pages/landing/hero-visual.css`. Uncommitted on `main`
  why: Saaz built four try-outs in another chat and picked this one; it shows "it talks to you about your code" at a glance
  rejected: the Ridge, Lens and Sketch ornaments and the old side-by-side panel (removed, with the `?hero=` switcher); the AI's three sketches (two voices, silent then out loud, the call)
  changed by the AI: the card's navy text and blue tint were pulled back to the site's ink, purple and white
2026-12-23 leaning: rework the landing page's example exchange so the candidate gets stuck and the interviewer nudges without giving the answer (start at the line-7 catch, drop the "how would you approach it" pair, keep four turns). Lines are drafted for Saaz to edit; no audio generated and nothing changed in the code yet
  why: outside feedback said the exchange is too clean to show what the interviewer does when someone struggles

2026-12-23 decision: Saaz chose the “Solve a coding problem” hero copy and a link to play the existing exchange in its own section. Wave stays silent.
2026-12-23 rejected: AI suggestion “You’ve solved this problem before ... second-guessing everything” sounded AI-generated to Saaz. Keep the original statement.
2026-12-23 decision: the landing page's example exchange now shows the candidate getting stuck and being nudged. Four turns: interviewer points at line 7 and draws it; "I guess they'd stay separate, right? They don't actually overlap."; "Right, but is there any gap between them?"; "They touch, so they should merge. That needs to be less than or equal." The opening "how would you approach it" pair is gone, the code is on screen from the start, and the fix lands on the last turn. Two new generated clips, `exchange-10.mp3` (voice "Will") and `exchange-11.mp3` (voice "Eric"), 52 credits. Still 17 seconds. Uncommitted on `main`
  why: outside feedback that the old exchange was too clean; the moment to show is the candidate reaching the answer themselves
  replaces: 2026-12-23 leaning: rework the landing page's example exchange

2026-12-23 leaning: Saaz is comparing three practice journey prototypes between feedback and problems. Local preview only at /?roadmap=trail, timeline or calendar. The last checkpoint is an illustrative offer email. No design chosen yet.
2026-12-23 decision: on the landing page, scrolling no longer stops Listen. While it plays, the reader's scroll takes over what is on screen and the voice picks up from wherever the scroll rests (the right clip, at the right point); Pause, Escape, or scrolling away from the scene stops it. Uncommitted on `main`
  why: Saaz found it annoying that any scroll stopped the demo, and wants the voice to match what is on screen
  replaces: "scrolling or a key press hands control back" in the 2026-12-22 note on the exchange clips

2026-12-23 leaning: Saaz rejected trail, timeline and calendar as generic. New local preview /?roadmap=thread#journey connects the selected feedback weakness to later interview questions and an illustrative offer email. Verify cross-session personalization before publishing.

2026-12-23 decision: Saaz chose the memory thread for the main landing page between feedback and problems. The example questions follow the selected weakness. Verify actual cross-interview memory before publishing.
2026-12-23 finding: the landing page's new "An interviewer that remembers you" section (`apps/web/src/pages/landing/MemoryThread.tsx`, from another of Saaz's chats, uncommitted) describes something the product does not do. The server only remembers which problems a person has seen (`apps/server/src/services/interview.ts`); nothing from a past report reaches the next interview. That makes it a fourth claim ahead of the product, with the problems heading, the company names and "Thousands of problems". Its last card is an example offer email, which implies users get offers; no user has
  AI's view, not decided: the message is the strongest reason on the page to come back, so build the feature (pass the last report's weak areas into the interviewer's prompt) rather than cut the section; drop or soften the offer email

2026-12-23 decision: Saaz approved the feedback redesign with exactly three choices. “Where do you struggle?” now shows evidence, a correction and a spoken example connected to the next interview. Dropped repeated scores and local CTA to keep focus on the coaching.
2026-12-23 decision: the landing page's "An interviewer that remembers you" section no longer uses frosted glass cards. The interviewer's and candidate's lines are plain large type on the backdrop (like the exchange scene); only the report note and the offer email are solid white sheets; the thread is the site's purple and runs down the left edge of the lines; the heading's second line is grey. Uncommitted on `main` (`MemoryThread.tsx`, `memory-thread.css`)
  why: Saaz asked how to make the frosted cards look less AI-made; four floating glass boxes in blue-grey were a third style on the page
  rejected: keeping four cards but making them solid white (AI's own lighter option; still four boxes in a zigzag)
2026-12-23 decision: the landing page's feedback scene and "An interviewer that remembers you" are now one scene in `Landing.tsx` (`Feedback`). The question and the three picks stay pinned on the left; on the right one line runs through three white sheets: this interview's report, the next interview, a few interviews later. The heading changes to "An interviewer that remembers you." when the second stop arrives, and a pick changes all three sheets. One light backdrop throughout, no white text. Uncommitted on `main`
  why: Saaz said the two sections did not feel cohesive and the white text looked odd, and asked for a rethink of the combined section
  rejected: the separate thread section with plain type on a darkening backdrop (AI's earlier version, same day); the example offer email at the end (AI removed it: it implies users get offers, and none has)
  replaces: 2026-12-23 decision: the landing page's "An interviewer that remembers you" section no longer uses frosted glass cards

2026-12-23 decision: Saaz wants the hero exchange driven only by scrolling. It starts at the question and rewinds to it. The waveform keeps moving as previously requested.
  replaces: the timed hero loop with scroll hand-off
2026-12-23 decision: the landing page's combined feedback and "remembers you" scene is now pinned and shows one step at a time beside the picks: this interview's report, the next interview, a few interviews later, the offer. Only the report is a sheet; the rest is plain type on the light backdrop, with a four-tick timeline along the bottom like the exchange's. It ends on an example offer, as Saaz asked. Uncommitted on `main`
  why: Saaz said the three-sheet version looked mid and AI-made (too many cards on the site), that it must end in the offer, and that the left stopped matching the right once you scrolled and switched picks
  rejected: three white sheets down a scrolling line (AI's version from earlier the same day); dropping the offer (AI's call, reversed by Saaz)
  replaces: 2026-12-23 decision: the landing page's feedback scene and "An interviewer that remembers you" are now one scene
2026-12-23 decision: the landing page's combined feedback and "remembers you" scene is ordinary vertical scrolling, with no pinning and no timeline. The picks and the report sit side by side; under them "An interviewer that remembers you." sits on the left and the story runs down the right column as plain type: next interview, a few interviews later, an example offer. Only the report is a sheet. Uncommitted on `main`
  why: Saaz said pinned scroll-driven scenes are overused on the page ("its just everywhere in this site") and asked for normal scrolling down
  rejected: the pinned one-step-at-a-time version with a bottom timeline (AI's, earlier the same day). Don't add more pinned scenes to this page
  replaces: 2026-12-23 decision: the landing page's combined feedback and "remembers you" scene is now pinned

2026-12-23 leaning: Saaz still found the memory section AI-generated. Kept normal scrolling and plain type, changed the three examples to short speaker-labelled transcripts. The candidate applies the lesson to Two Sum without prompting. Offer is a single inbox row.

2026-12-23 leaning: Saaz asked for a visual and opposite-side heading in the memory section. Trying an illustrative waveform ridge above a transcript on the left and heading with next/later controls on the right. All three feedback choices update both excerpts.

2026-12-23 leaning: Saaz likes the ridge and flipped layout, trying a reversible scroll transition between the two interview excerpts instead of buttons. Normal page scrolling, no pinning.

2026-12-23 decision: Saaz removed the example offer email because it felt random. The interview examples lead straight into problems.

2026-12-23 leaning: Saaz found the later interview swap late and disconnected. Now both excerpts share one ridge. The later example enters below the first, with copy specific to the selected weakness.

2026-12-23 leaning: Saaz likes the existing ridge. Local comparison at /?memory=opening or /?memory=carry keeps the visual, testing a single opening question and a report note carried forward on scroll. Regular landing unchanged.

2026-12-23 leaning: Saaz likes Carry forward visually. Simplified the three notes and next questions to reference the earlier mistake explicitly. The path now begins at bottom center of the report. Preview only.

2026-12-23 decision: Saaz chose Carry Forward for the regular landing page. Selected feedback flows from the report to the next interview question over the waveform ridge. Cross-session behavior still needs verification before publishing.
2026-12-23 finding: reviewed the whole landing page at 1440x900, 1024x700 and phone size after Saaz's latest changes (hero driven by scroll, feedback with a note that travels from the report to the next interview). Two fixes made, uncommitted: on phones the exchange's first line ran into the whiteboard (gap widened), and the hero's "Hear a 17-second example" jump now goes through the eased scroll so it can't be pulled back mid-ease. Left alone: `MemoryThread.tsx` and `memory-thread.css` are no longer imported anywhere, and clips 1 to 5, 7 and 8 in `apps/web/public/landing` are unused; both are safe to delete once Saaz says so
2026-12-23 leaning: put the coded landing page and app on the existing bridge-jobs.com instead of buying a new domain. Saaz raised both options; the AI recommends reuse. The domain's DNS is at Vercel and `www` points at Framer today, so the switch is a DNS change once the app is deployed. Not decided
  why: it is already owned, it matches the 2026-12-20 decision that the candidate page replaces the bridge-jobs.com site, and "jobs" still fits candidates
  checked 2026-12-23, looked unregistered (registry lookups, not a registrar quote): bridgeinterviews.com, bridge-interview.com, outloudinterview.com, bridgeinterview.ai/.dev/.app/.co, bridgepractice.ai/.dev/.app, bridgeprep.ai/.dev/.co/.io. Taken: trybridge, usebridge, getbridge, joinbridge, heybridge, bridgeprep, bridgepractice, practicebridge, interviewbridge (.com)
  blocked by: the swap needs the app deployed, which waits on Aditya's spending limit (tasks.md)
2026-12-23 decision: the hero's offers line now reads "Used to get offers from" Stripe, Amazon, Microsoft, in Saaz's words
  why: Saaz did not want "Built by engineers with offers from"
  replaces: 2026-12-22 decision: the landing page has an offers strip under the hero (its wording and the "worded as the founders' own offers" rule)
  AI's caution, raised with Saaz: the new line says Bridge itself produced those offers. It is only true if the founders practised with Bridge for them; the interviewer was built this month
2026-12-23 decision: the landing page nav gets a "Notes" link, at Saaz's request ("add back bridge notes"). It opens his Substack archive in a new tab. Uncommitted
  why: the old bridge-jobs.com has a Notes page (a founders' intro and three posts that all link to that Substack); Saaz wants it kept "just in case"
  open: the old page's intro and posts are about hiring, not practice. A page of its own inside the app was not built
2026-12-23 leaning: nav labels. Saaz says "How it works, Feedback, Problems" isn't cutting it. The AI renamed the first to "Demo" (it scrolls to the example exchange) and left the rest for Saaz to word. Uncommitted, not agreed
2026-12-23 decision: Bridge Notes is a page in the app at `/notes`, copied from the old bridge-jobs.com/notes at Saaz's request: same heading, intro, the three post cards with their pictures, and "See the full archive". The landing nav's Notes link goes there
  replaces: 2026-12-23 decision: the landing page nav gets a "Notes" link (it opened Substack directly)
  differs from the old page: the card titles use Instrument Serif, because the old site's Mazius Display is a paid font we don't have files for
  open: the intro still talks about hiring and recruiting, word for word from the old site
2026-12-23 finding: `npm run check` fails on a busy machine. With the Mac's load average around 25 to 36, the tests that stop an infinite loop (`apps/server/test/runner.test.ts`) and the ten-minute warning test (`director.test.ts`) time out or miss their time limits. They passed three times earlier the same day and no server code changed in between. A different test failed on each rerun
2026-12-23 leaning: a critique Saaz received says the landing page changes atmosphere five times and should pick the ridge and run it through the page. The AI's view: half right. Keep the sky-to-underground descent Saaz likes, but tie it together: one hue family across the backdrops, the ridge line as the repeated motif, and the feedback scene's lilac cloud is the one that breaks the order (it goes back up into cloud after the mountains). Not decided, nothing built

2026-12-23 finding: competitor check (web search plus each site's own page, numbers self-reported). Voice interviewer plus live editor is no longer rare: DevInterview.AI (4,000+ engineers, from $8.33/mo, compares to your last session), Thita.ai (30,000+ engineers, India-priced), Devana (voice "Josh", paste any LeetCode problem, cross-session patterns), RoundReady, MockInterviewAI. interviewing.io has a free AI interviewer (200 problems) and Hello Interview (250,000+ users) has a spoken AI for system design only. Final Round AI (10M+ users) does spoken practice but sells live cheating. Voice-on-LeetCode extensions already exist and are tiny: LeetDuck (130 users), Code Coach, SyntaxNext
  why it matters: "an interviewer that remembers you" is already claimed by DevInterview.AI and Devana, so it is not a moat by itself; and the LeetCode extension idea has three small precedents to study before building
  corrects: 2026-12-20 finding "none shows a voice interview on the first screen" (true of the big sites, not of the small voice-first ones)
  not checked: LeetCode's own site (blocked), prices behind sign-in, any product actually tried
2026-12-23 decision: the landing page's backdrops now read as one descent in one violet family: cloud (hero), dusk mountains (exchange), the pale valley under them (feedback), underground (problems, close). Saaz said "Build both" to the AI's two changes. Uncommitted on `main`
  what changed: the hero fog went from grey-teal to grey-violet; the feedback scene's lilac cloud became pale, low ridges in dusk haze (same ridge maths as the exchange's mountains, kept light)
  why: a critique said the page changes atmosphere five times; the real break was the feedback scene going back up into cloud after the mountains
  rejected: one ridge running through the whole page (the critic's idea; it would drop the sky-to-underground descent Saaz likes and the dark ending)
  kept light on purpose: Saaz rejected a dark feedback scene on 2026-12-22

2026-12-23 finding: first screens of seven competitors compared with ours (desktop, first screen only). Our hero picture is not unique: DevInterview.AI and RoundReady both show a code card, an interviewer line, a waveform and a timer on the first screen. RoundReady's headline ends "before it counts", the same words as our closing line "Say it out loud before it counts." What no one else has: the headline "Interviews are out loud. Your practice isn't.", feedback tied to a timestamp, starting with no sign-up, and a calm look (the others are dark terminal, SaaS blue, sage brutalist, or cream-and-orange)
  why it matters: the page should lean on the headline and the timestamped report, not on the hero card, and the closing line may want new words
  not checked: below the first screen on their pages, phones, or trying any product
2026-12-23 leaning: Saaz asked whether the hero text is too muted and easy to click away from. The AI's view: the headline's words are the page's strongest asset (no competitor has them), but its punchline "Your practice isn't." is the grey half, and the best hook, "Hear a 17-second example", is a small text link. Suggested: swap which line is grey, and make the example a real second button. Not decided, nothing built
2026-12-23 decision: in the hero, "Interviews are out loud." is now the grey line and "Your practice isn't." the ink line, and "Hear a 17-second example" is an outlined button with a small purple waveform beside Start. Saaz said "Build both". Uncommitted on `main`
  why: Saaz felt the hero text was muted and easy to click away from; the punchline was the faded half and the best hook was a small text link
  replaces: 2026-12-23 leaning: Saaz asked whether the hero text is too muted
2026-12-23 rejected: swapping which headline line is grey (the AI's idea, built and shown). Saaz didn't like it. The hero is back to "Interviews are out loud." in ink and "Your practice isn't." in grey. The outlined "Hear a 17-second example" button stays
  replaces: 2026-12-23 decision: in the hero, "Interviews are out loud." is now the grey line (the headline half only)

2026-12-23 finding: a second hero is built as a try-out, shown only in development at `/?hero=silence` (`apps/web/src/pages/landing/HeroSilence.tsx`, `hero-silence.css`, and a two-line switch in `Landing.tsx`). Uncommitted on `main`. Saaz asked for it after seeing that DevInterview.AI and RoundReady use the same code-card hero as ours
  what it is: six minutes of one interview (12:00 to 18:00) as three lanes: the interviewer's voice, your voice, your keyboard. Your voice goes flat for two minutes ("14:20 · two minutes of silence") while the keyboard stays busy. Scrolling moves a playhead; past the gap the interviewer says "Talk me through what you're writing.", you answer, and the report note appears, citing 14:20. Words reuse the feedback scene's first case
  not decided: whether it replaces the current hero card. The default page is unchanged
  checked: desktop, three scroll positions, no console errors, type check and lint. Not checked: phones (the preview's phone size did not render it properly), reduced motion

2026-12-23 rejected: the silence hero (the AI's idea, built as a try-out at `/?hero=silence`). Saaz looked at it and said no. The try-out files and the switch in `Landing.tsx` are removed; the hero stays the code card
  replaces: 2026-12-23 finding: a second hero is built as a try-out
  still open: the code-card hero is shared with DevInterview.AI and RoundReady; no replacement idea is chosen

2026-12-23 rejected: a launch video made by screen-recording a scripted scroll down the landing page with the generated example voices (the AI's idea). Saaz called it tacky
  why: it is a tour of a website, not a film about the product. No replacement is chosen yet; the AI's next suggestion is one real spoken moment (the question, the pause, the answer) with a real voice

2026-12-23 leaning: the launch video should feel sleek and modern but fast and young (Saaz's words). Not built; no script agreed
  why: Saaz liked OpenAI's and Anthropic's films but wants more pace. The AI's suggestion: about 20 seconds, cut on a beat, real student voices, with one held silence after the interviewer's question as the only still moment
2026-12-23 leaning: Saaz asked about using the clickable walkthrough (docs/landing-walkthrough/) as an interactive hero. The AI's view: not as the hero. It is the same piece that sat on the page as "Now you try" and that Saaz replaced on 2026-12-22 because it wasn't speaking to him; a hero has to work with no clicks, and the scroll-driven card already tells the same line-7 story without asking for any. One part worth taking: let the visitor click the `<` on line 7 in the hero card to fix it. Not decided, nothing built

2026-12-23 working-on: a launch video. A rough cut (animatic) is built as a development-only page at `/animatic` (`apps/web/src/pages/landing/Animatic.tsx`, one lazy route in `App.tsx`). Uncommitted on `main`
  what it is: 12 bars at 124 bpm, about 23 seconds, every cut on a beat. Alone at a desk, the music stops for the interviewer's question and a held silence, "Out loud is harder.", then the answer, the line 7 fix, tests, whiteboard and report over a house beat, three people saying one line to camera, and the end card. Saaz is the student in it; hatched boxes mark the shots still to film
  stand-ins: the beat is made in the browser, the voices are the landing page's generated clips, and the end card has no address because the app is not deployed
  not decided: whether Saaz likes the pacing; the real track (needs a licence) and the real voices
  checked: every shot as a still, a full play-through with no console errors, type check and lint. Not checked: how it sounds (the AI cannot hear it), including where the interviewer's clip is cut

2026-12-23 decision: working screens (`/practice`, `/history`, the report, preflight, privacy) keep the landing page's type, colours, panels and pill buttons but drop its staging: no fog backdrop, no hero-size headlines, no entrance motion. A plain sticky bar and small page titles instead (`AppShell`, `PageHeader`)
  why: Saaz asked whether the site felt too much like a landing page and not a built app. It did: every app screen opened with fog and a 52px headline and had almost nothing to do or look at. NeetCode and LeetCode feel like apps because of fixed structure, density and your own state on every screen
  replaces: 2026-12-22 decision: every app screen uses the landing page's look (the look stays, the staging goes)
2026-12-23 decision: `/practice` is a real home: a start panel, "Your feedback so far" (each feedback area averaged over your scored interviews, the weakest called out with what the newest report said), a problem table (difficulty, solved or tried, parts reached, best score, last tried, start a chosen problem) and recent interviews. History rows and the report lead with the problem name; rows show overall score, weakest area and length; the report has a score strip on top. Uncommitted on `main`
  why: this is the first screen that shows a person over time, which the landing page's "remembers you" line promises and competitors don't show for speaking
  how scores are made: "overall" is the mean of the areas that had enough evidence, worked out in the browser (`apps/web/src/lib/sessions.ts`). Nobody has agreed that this is the right overall score
  checked: `npm run check` passes; each screen looked at with real data. Not checked: the browser tests (Playwright's browser isn't installed on this Mac) and phone width
2026-12-23 finding: new `GET /api/problems` (signed in) lists every problem as id, title, difficulty and follow-up titles, with a `ProblemSummary` type in `packages/shared/src/problems.ts`. Aditya: your "store problems in the database" task should keep this endpoint working. `ModeCard` is gone, replaced by `StartPanel`


2026-12-24 decision: the landing page's problem cards (the ring and wall) are white sheets in the hero card's style, each with the problem's own sentence and one of its own examples as a Python call and answer; the dark glass card with a pink glow, company pill and coloured difficulty dot is gone
  why: Saaz said the cards looked good but AI-generated; the glow, glass pill and traffic-light dot were the stock look, and the cards were mostly empty
  note: uncommitted on `main` in `apps/web/src/pages/landing/Landing.tsx`. The lines and examples are copied by hand from `apps/server/src/problems`, so they need updating if a problem changes. Company names are still the random placeholders, now plain text at the foot of each card. Saaz has not yet said whether he likes the new cards.

2026-12-24 leaning: the landing page's problem cards are not settled: Saaz doubts white and wants the company to stand out more, so five styles (Ink, Label, Split, Stone, White) sit behind a "Card style" picker at the foot of the problems scene, in development only, for him to choose from
  why: Saaz, on the white cards: "idk if white is the play and the companies are a little harder to stand out here"
  note: in every style the company is now first on the card, top left. Uncommitted in `apps/web/src/pages/landing/Landing.tsx`. Once he picks, delete the picker (`CARD_LOOKS`, `.r-pick`) and the other styles.
  replaces: 2026-12-24 decision: the landing page's problem cards (the ring and wall) are white sheets

2026-12-24 decision: the landing page's problem cards are the white sheets, with the company first (top left, bold), then the title, the problem's own sentence and one of its examples; the style picker and the Ink, Label, Split and Stone styles are deleted
  why: Saaz compared the five and said "lets go with white"
  rejected: Ink, Label, Split, Stone (AI-made options; Saaz chose white over them)
  note: uncommitted on `main` in `apps/web/src/pages/landing/Landing.tsx`. The lines and examples are copied by hand from `apps/server/src/problems`. Company names are still random placeholders.
  replaces: 2026-12-24 leaning: the landing page's problem cards are not settled
2026-12-24 decision: the `<` on line 7 of the landing hero card is clickable. Clicking it plays the rest of the exchange in about 2.6 seconds without scrolling: `<=`, the answer, three tests passing, the report line. Scrolling still drives the card; scrolling away and back to the top puts the bug back. Saaz said "Add the fix". Uncommitted on `main`
  why: taken from the clickable walkthrough (docs/landing-walkthrough/), which Saaz asked about as a hero; the AI advised against the whole walkthrough there and for this one click
  changes: 2026-12-23 note "Saaz wants the hero exchange driven only by scrolling" now has this one click as an exception
  replaces: 2026-12-23 leaning: Saaz asked about using the clickable walkthrough
2026-12-24 rejected: the clickable `<` on line 7 of the hero card (the AI's idea, built and shown). Saaz: scrolling already makes the same switch, so the click adds nothing. Removed; the hero card is driven only by scrolling again
  replaces: 2026-12-24 decision: the `<` on line 7 of the landing hero card is clickable

2026-12-24 finding: Saaz watched the launch video rough cut at `/animatic`: "not bad", but too fast to follow, the visuals repeat (the code editor keeps coming back), and the ending should be the landing page's closing background with its fade. He wants a storyboard agreed before anything more is built
  next step: the AI proposed a slower 16-bar storyboard (about 31 seconds, words held a full bar, the editor shown once, one visual idea per scene). Not agreed yet; the rough cut is unchanged
2026-12-24 decision: by default the app picks the next interview and says why; choosing a problem yourself from the library is the second path. Home leads with one "Your next interview" card (difficulty, topic, the focus, a Start button) in place of the difficulty-and-language start panel
  why: Saaz, asked "app picks by default, library second?": "App picks". In a real interview you don't choose the question, and the report should lead somewhere
  note: not built. The AI's proposed rules, not yet agreed line by line: difficulty steps up after passing every part with good scores and down after being stuck on part 1; topic favours unseen problems, then failed ones after a gap; the focus (a rubric area such as testing) is set by briefing the interviewer with recent reports, not by the problem; a first visit asks nothing and is medium. Needs topic tags on problems (a shared-file change, lands first) and the interviewer reading past reports. With 11 problems the picker runs out of unseen ones fast. Open: hide the problem's title on the card until the interview starts (the AI suggests yes)

2026-12-24 decision: the launch video is a marketing video, and its storyline is either "the gap" (you can solve it alone, out loud is harder, here is the product) or "before and after" (someone freezes in an interview, then talks through it easily after practising)
  why: Saaz: a live take or a founder talking to camera "is like a YC video", not marketing
  rejected: a founder-to-camera video and an unedited live take (both the AI's options)
  open: which of the two; the AI suggests before and after, with the product as the middle act

2026-12-24 decision: the launch video's storyline is three acts: the freeze (someone who knows the answer can't explain it in an interview, no music), the practice (the product section, on the beat), the after (same room, same question, they just start talking), then "Say it out loud before it counts." on the landing page's closing smoke
  why: Saaz chose it over the plain "gap" version; it gives the viewer a person to follow and still gives the product the middle of the video
  rejected: plain "the gap" with no interview scenes (the AI's earlier rough cut)
  replaces: 2026-12-24 decision: the launch video is a marketing video, and its storyline is either
2026-12-24 finding: a first-pass storyboard for it is at docs/launch-video-storyboard.html: 13 shots, about 31 seconds, with a list of what to film. Not agreed shot by shot. The rough cut at `/animatic` still shows the old story and is out of date

2026-12-24 decision: in the launch video the interviewer is never on screen: only a voice from off screen. Saaz is the only person filmed in the interview scenes, shot tight on phones
  why: Saaz: two students acting out an interview would look weird. The storyboard (docs/launch-video-storyboard.html, shots 1, 2 and 11) is updated

2026-12-24 decision: the launch video's pitch is that a real interview is a back-and-forth with someone who watches you work, not only explaining out loud; practising alone has no other person. The video must show Bridge reading the code, drawing on the whiteboard and pushing back
  why: Saaz, answering the AI's critique that the middle of the video sold bug-finding while the story sold speaking
  changed: docs/launch-video-storyboard.html is now a second pass: 14 shots, about 35 seconds. The freeze is an interruption mid-solution ("Wait. What happens on line 7?"); act 2 is one four-turn exchange (reads code, draws the example, you get it wrong, it nudges, you fix it), then the report; the after is the same interruption, answered. Three new lines in it are not agreed
2026-12-24 decision: the app's map is six screens: Landing, Home, Problems, Room, Report, History, with Home, Problems and History in the top bar. Problems moves off Home to its own page; Privacy moves to the footer. Home is short: the next-interview card, progress by area, the last few interviews
  why: Saaz, shown the map and flows: "Map looks right"
  note: not built. The joins agreed with it: a visitor who has done an interview lands on Home, not the landing page; the room goes straight to the report, which shows code and tests at once while scores fill in; the report ends with the same next-interview card as Home; a closed tab keeps the interview open for a while, then it ends and still gets a report; "save your progress" sign-in is offered after the first report (this changes the 2026-12-17 "no sign-in screen" rule to "no sign-in before the first report", optional after). Still open: hide the problem's title on the card; where settings live (the AI suggests a menu in the top bar); progress stays on Home for now
  changes: 2026-12-23 decision "`/practice` is the app's home: start panel, feedback so far by area, the problem table and recent interviews"

2026-12-24 decision: Saaz agreed the second-pass storyboard and its three new lines ("Your practice never talked back.", "An interview is a conversation. Practise one.", the caption "It pushes back")
  why: Saaz: "Lines are right"

2026-12-24 finding: the rough cut at `/animatic` (apps/web/src/pages/landing/Animatic.tsx, development only, uncommitted) now follows the storyboard: 20 bars at 124 bpm, about 39 seconds, four seconds longer than the storyboard's 35 because the example voice clips need the room
  why: stand-ins still in it: a browser-made beat, the landing page's generated voice clips for the practice exchange, the browser's own voice for the three filmed lines, hatched boxes for the five shots to film
  replaces: 2026-12-24 finding: storyboard at docs/launch-video-storyboard.html; animatic out of date
2026-12-24 decision: the app picks from a track, not at random, and the track is worked backwards from a goal the user sets, as in other learning apps. It must stay simple
  why: Saaz: "it would be a lot easier for our users if they can set a goal ... and then we work backwards from that goal, maybe even a calendar or something, but i dont wanna overcomplicate this either"
  note: not built, and the shape below is the AI's proposal, not agreed. Goal = two answers after the first report: what for (general now; a company later, once company data is real) and by when (a date, or none), plus how many interviews a week. The plan is one sentence ("9 interviews before 14 Jan, 3 a week") and Home shows this week's count and the next-interview card. A track is stages by topic, 2 to 4 interviews each, with a hidden-topic checkpoint mock per stage; results bend it (repeat, step down). Falling behind refits the plan quietly, no streaks or guilt. No calendar screen: at most an "add to my calendar" link later. Needs about 30 to 40 problems (the app has 11) and topic tags
2026-12-24 leaning: the goal lets users enter the companies they want to practise for, and a date they want to be ready by if they have one
  why: Saaz: "maybe they can enter companies they wanna practice for, and then if they have a date they wanna be ready for"
  note: the AI's proposed shape, not agreed: companies (up to three, or "not sure yet"), level (internship, new grad, experienced), one date or none, pace defaulting to three a week. Until real company question data exists, a company changes only the style: difficulty mix, topic weights, format and how the interviewer pushes, labelled "in the style of", never "asked at". Open: hand-written profiles for a short list of companies with sources, with every other company mapped to a type (big tech, startup, finance), or no company step until the data is real
2026-12-24 decision: the goal has a company answer, backed by a short hand-written list of company styles; any other company maps to a type (big tech, startup, finance) and the app says so. A company changes only the style (difficulty mix, topic weights, format, what the interviewer pushes on), labelled "in the style of", never "asked at"
  why: Saaz, offered the short list or no company step until question data is real: "yea add the list"
  rejected: no company step until the data is real (the AI's other option)
  note: not built. Twelve names are proposed (Google, Meta, Amazon, Microsoft, Apple, Netflix, Stripe, Uber, Airbnb, Databricks, Bloomberg, Jane Street); no profile is written, and each must come from sources we can point to
  replaces: 2026-12-24 leaning: the goal lets users enter the companies
2026-12-24 finding: the whole product is drawn on one page at docs/product-map.html: the loop (goal, plan, next interview, interview, report), five flows, a sketch of all eight screens with every feature marked built, partly built or not built, the goal arithmetic, an eight-stage track against today's 11 problems (four stages have none; about 22 more problems needed), the picking rules, a nine-step build order and what is still open
  note: Saaz asked for it and has not reviewed it yet. The stage list, the topic each current problem is filed under and the build order are the AI's proposals. Artifact: https://claude.ai/artifact/2bR6cyDeDxtig9P1LnB3uS (private to Saaz)

2026-12-24 decision: Server-led is the voice design to keep. Agent-led is still in the code and on the start-screen switch; removing it is not agreed yet
  why: every spoken run since 2026-12-20 was Server-led and the one with the board, hints and parts "went really well"; its faults were fixable in our code (typing wait, wording rules); it reads the current code on every reply and keeps hints on the server. Agent-led spoke duplicate replies, repeated a nudge 5 times, and was never tried by voice with the board
  rejected: one more Agent-led spoken run on Largest Number before choosing (the AI offered it; Saaz chose now). So there is still no same-problem comparison, and Agent-led is untested rather than shown worse
  cost: Server-led needs the second port and a public address for it at deploy; one call drop is still unexplained
  replaces: 2026-12-18 decision: two voice designs run side by side until one is picked

2026-12-24 finding: the launch video's rough cut (`/animatic`) now uses ElevenLabs for all sound: a generated 34-second instrumental house track (measured at 124 bpm) and four generated lines in `apps/web/public/animatic/` (the off-screen interviewer in the voice "Chris"; the candidate's three lines in Saaz's own cloned voice "Saaz"). Bridge's two lines are still the landing page's clips (voice "Eric"). Made with the key in `apps/server/.env`; about 50 credits, and the account has roughly 4,500 left this period
  why: Saaz asked for ElevenLabs voices and better music, and said an unlicensed track is fine for the rough cut. These files sit in the web app's public folder and are uncommitted: move or delete them before any deploy

2026-12-24 rejected: shader gradients and full-screen waveforms in the launch video's product shots (the AI's design). Saaz: they "look so AI". The product shots are now plain paper or ink with the code, the board and the spoken words set large; only the end card keeps the site's closing smoke. Saaz also wants cooler animations than these; none chosen yet

2026-12-24 rejected: the launch video's before-and-after ending, where the same interview question comes again and is answered (the AI's three-act structure, agreed earlier the same day). Saaz: it is "kinda goofy". He also says the rough cut's visuals look AI-generated overall and the transitions are weak, and wants to go back to the drawing board
  instead: Saaz suggests ending on a visual of the practice-problem roadmap. That feature (a track worked backwards from a goal) is decided but not built, so showing it is a promise until it exists
  replaces: 2026-12-24 decision: three-act storyline (freeze, practice, after)

2026-12-24 finding: Saaz likes the first launch-video rough cut (2026-12-23) best, because the beat lined up with what happened on screen. It is restored from the session history as `apps/web/src/pages/landing/AnimaticFirst.tsx` at `/animatic-first` (development only, uncommitted); the later cut stays at `/animatic`
  why: any new version should keep that property: every on-screen event lands on a beat

2026-12-24 leaning: the launch video should be rebuilt on the first rough cut's method (a beat grid written first, every on-screen event placed on a beat), not on the later cuts' method (picture following voice clips and a generated track). The AI's analysis; Saaz has not chosen the next version yet
  why: Saaz liked the first cut best for exactly that. Its known faults, from his own earlier feedback: too fast to follow, the editor repeats, drawn mock-ups look AI-made

2026-12-24 finding: Saaz finds the first rough cut punchier than the later ones, except its question-and-silence part (bars 3 and 4, where the music stops for about four seconds). A tighter opening is at `/animatic-first?tight`: the beat keeps building under "Out loud is harder." and the stop for the interviewer's question is one bar with no counted silence. The original stays at `/animatic-first`. Saaz has not seen the tight one yet

2026-12-24 finding: a third launch-video rough cut is at `/animatic-3` (`apps/web/src/pages/landing/AnimaticThree.tsx`, development only, uncommitted). It is made the first cut's way (a beat written in the browser at 124 bpm, every on-screen change on a beat, 16 bars, 31 seconds) but the picture is the app's own room and report laid out with the app's own styles, with a camera that moves across them, and no drawn cards, gradients or waveforms. Story: you can solve it alone; an interview talks back; one interruption; then Bridge points at line 7, writes on the board, you answer and fix it, tests pass, the report cites the moment, a list of what to practise next, the closing line on the site's smoke
  why: Saaz asked for something that feels like the first version, tells a better story and does not look AI-generated
  note: the "What to practise next" screen is not in the app (the next-interview feature is decided, not built); the problems on it are real, their order and reasons are an example. The screens are rebuilt from the app's markup, not screen recordings. No filmed shots are needed in this cut. `/animatic` and `/animatic-first` are kept for comparison

2026-12-24 finding: Saaz likes the feel of the third rough cut (`/animatic-3`) better, meaning bars 1 to 8 (alone, the interruption, line 7, the board, the answer, the fix). He does not like bars 9 to 15 (the report, the what-to-practise-next list, the closing line build) and wants that half rethought before anything is built
  why: Saaz: "idk if i fw scenes 9-15, lets go back to the drawing board"

2026-12-24 decision: the launch-video rough cut (`/animatic-3`) ends differently: after the fix, one line of feedback as a hit ("Missed bookings that touch.", with its minute), then a run through four other problems from the app, each with a question from Bridge, then four problem names a beat, then the closing line on the smoke. 14 bars, 27 seconds. Built
  why: Saaz picked it from four endings; the report and next-problems list were pages of text after the climax
  rejected: stopping right after the fix; feedback as three hits; cutting to Saaz on camera (all Claude's options, not picked)
  note: the questions in the run and the code under them are written examples; the problems are real ones
2026-12-24 finding: Saaz said the whiteboard shot felt weird in silence, so Bridge now speaks through it ("Ends at 3, starts at 3. One booking, or two?", generated, `apps/web/public/animatic/bridge-board.mp3`); the answer and the fix moved later to make room. He also says the video needs to be more distinctly Bridge and asked whether having no founders in it is fine. Both open

2026-12-24 rejected: the launch-video ending that ran through other problems with a question each (bars 9 to 11 of `/animatic-3`). Saaz: viewers don't need time to work out what each problem is, they need to know what the product does
  replaces: 2026-12-24 decision: the launch-video rough cut (`/animatic-3`) ends differently
2026-12-24 finding: `/animatic-3` now follows the worked example with four plain statements, two beats each, each over the part of the room that does it ("It talks with you.", "It reads your code.", "It draws on the board.", "It runs your tests."), then "Then it tells you what to fix.", then the closing line. 13 bars, 25 seconds. Saaz has not seen it

2026-12-24 finding: Saaz says the "what Bridge does" messaging in `/animatic-3` is right ("much better messaging"). Tweaks made at his ask: the whiteboard types its lines; the candidate's line is no longer Saaz's cloned voice (now a stock ElevenLabs voice, `apps/web/public/animatic/candidate-fix.mp3`); an opening line "Coding interview coming up?" over bar 1 so it is clear what this is; and Bridge's look runs through the cut (indigo for everything Bridge says or does, a logo mark on the room from the drop, the site's smoke behind the dark type shots)
  why: Saaz: his voice sounded weird there; the video should be more distinctly Bridge; unsure the start says it is interview practice

2026-12-24 finding: in `/animatic-3` the four "It…" statements now get a bar each (they were two beats each, which Saaz found too fast), making the cut 15 bars, 29 seconds; the smoke is back to the end card only
  why: Saaz: "little too fast in the middle and we should save the last page effect for the end"

2026-12-25 finding: `/animatic-3` retimed again: the four "It…" statements get three beats each (two was too fast, four too slow for Saaz), so the cut is 14 bars, 27 seconds. Voices now ease in and out, the music dips under them, and the candidate's answer starts half a beat after Bridge finishes; the separate tests-pass beat is gone (the fix lands on the last beat of bar 8). `/animatic-3?cold` is a version that drops the two set-up lines ("You can solve it alone." and "An interview talks back.") and goes from one bar of typing straight to the interruption, 12 bars, 23 seconds, for Saaz to compare
  why: Saaz: statements "too slow now", "the talking is a little abrupt, esp when the woman responds", and asked whether to cut straight in with "what happens on line 7"

2026-12-25 finding: in `/animatic-3` the four statements are now one beat each and two words each ("It talks." "It reads." "It draws." "It tests."), all in one bar, because Saaz found three beats each still slow. The cut is 12 bars, 23 seconds (10 bars with `?cold`). He is also reading five other storyboard directions and has not picked one; he is not sure the current cut is the one

2026-12-25 finding: the two set-up lines in `/animatic-3` now read "You can practise alone." then "But an interview talks back." (Saaz's wording idea: practise alone, BUT an interview talks with you)

2026-12-25 decision: the "what it does" bar of `/animatic-3` is three statements, "It talks." "It reads." "It writes.", one a beat with the third held. "It draws." became "It writes." (the interviewer writes examples as text, it does not draw) and "It tests." was dropped
  why: Saaz: running tests is assumed, and three is the right number

2026-12-25 leaning: Saaz thinks the start and ending of the launch-video cut (`/animatic-3`) are its strongest parts and the exchange between interviewer and candidate (bars 5 to 8) is the weakest. Claude agrees and thinks the causes are generated voices, two different voices for the interviewer, and too much to follow in eight seconds. Not yet decided how to fix it

2026-12-25 finding: in `/animatic-3` the interruption in bar 4 is now in the same voice as Bridge's other lines and labelled "Bridge" (it was a different voice labelled "Interviewer"). Saaz agrees the two big problems with the exchange are that it asks the viewer to follow a bug and that nobody is seen reacting, and likes putting a person in it. How to cut the exchange down is proposed, not built

2026-12-25 decision: the exchange in the launch-video cut (`/animatic-3`) is cut to three things: Bridge asks, the person answers out loud, the fix lands and the line goes green. Bridge's "Look at line 7." and the spoken whiteboard example are out of the exchange (the board still shows under "It writes."). A person appears in a call-style tile in the corner; it is a marked placeholder until a clip is filmed. 11 bars, 21 seconds (9 bars with `?cold`). Built
  why: Saaz agreed the exchange asked viewers to follow a bug and had nobody reacting, and liked putting a person in it
  ask: Saaz to film about five seconds on a webcam or phone: a small "oh" at the question, the answer said out loud ("They touch, so they should merge."), a half-smile when it passes. Their real voice replaces the generated one

2026-12-25 finding: in `/animatic-3` Bridge's question now sits in an indigo speech bubble over the room (Saaz's idea) instead of a full black type shot, and stays up for the first half of the next bar. The person in the tile has a stand-in stock voice for the reaction ("Oh, wait.") and the answer, and all voices are louder with the music dipping further under them, because Saaz could not hear the exchange well enough to judge it

2026-12-25 decision: the exchange in `/animatic-3` is now about an empty list, not bookings that touch: Bridge asks "Wait. What if the list is empty?", the person says "Oh. It crashes." then "I need to check for that first.", and a whole new line (`if not intervals: return []`) types in and goes green. The code on screen really does crash on an empty list at line 3
  why: Saaz agreed the old answer ("They touch, so they should merge.") meant nothing without the problem, the question was vague, and a one-character fix was too small to see
  replaces: 2026-12-25 decision: the exchange in the launch-video cut (`/animatic-3`) is cut to three things (same three steps, new content)
2026-12-25 finding: bars 1 to 3 of `/animatic-3` are now one continuous shot: the code keeps typing in the room while the three opening lines land over it as captions, and it finishes just as Bridge cuts in. Before, two full-screen text shots sat between the typing and the interruption
  why: Saaz: it was not clear you were working on something and then Bridge interrupted

2026-12-25 finding: `/animatic-3` has four music options, switched with the 1 to 4 buttons in its transport bar (or `?music=N`): 1 the house beat so far, 2 a two-step beat, 3 a deeper beat, 4 the generated ElevenLabs track from the earlier cut. Saaz says the current sound "isn't terrible" and asked for licensed options or more to try. The ElevenLabs account has about 4,000 credits left until about 2026-12-30, so no new tracks were generated. The two set-up lines are back in huge type, now over the washed-out room with the code still typing behind them (Saaz's idea)

2026-12-25 leaning: for the launch video's music, Claude recommends keeping the built-in beat while the picture is still changing, then licensing one real house track once the picture is locked, setting the cut's tempo to that track, and keeping our own hit sounds on top of it for the on-screen events. Saaz's requirement is that the beat matches what happens on screen. Not decided

2026-12-25 leaning: Saaz likes the generated ElevenLabs house track best of the four music options in `/animatic-3` ("more upbeat and varied"). It is now the default and runs under the whole cut: muffled and opening up through the set-up, silent for Bridge's question, full from the drop. `?music=1`, `2`, `3` still give the built-in beats. Its licence for a public launch video has not been checked

2026-12-25 leaning: Saaz prefers the generated track only from the drop, with the built-in beat for the opening, over the track running throughout. `/animatic-3` now offers three labelled choices in its transport bar: Original (`?music=1`), Track after the stop (`?music=4`, the default) and Track throughout (`?music=5`)
  replaces: 2026-12-25 leaning: Saaz likes the generated ElevenLabs house track best of the four music options

2026-12-25 decision: the launch-video cut (`/animatic-3`) uses the built-in beat for the opening and the generated ElevenLabs track from the drop (button 2, the default). Saaz picked it over the track running throughout
  why: the drop needs contrast with the opening; the track throughout made the drop the same music getting louder

2026-12-25 rejected: for the launch video's opening, starting cold on Bridge's question and opening on the interruption then rewinding. Saaz: both are confusing, not eye-catching. A try-out of the first line in huge type from the first frame is at `/animatic-3?hook`; Saaz is not convinced and has not picked it
2026-12-25 rejected: the first line of the launch video in huge type from the first frame. Saaz: it loses the contrast of the full-screen lines that follow. The opening stays a small caption over the room, then two huge lines; the `?hook` try-out is removed

2026-12-25 decision: in the launch-video cut (`/animatic-3`) the closing smoke now arrives with the logo on the held final chord, not a bar earlier under "Say it out loud before it counts.", which now plays on plain black
  why: Saaz asked for the effect to land with the final sound, so the ending has one landing

2026-12-26 decision: the feedback bar of the launch-video cut (`/animatic-3`) is now on paper, not black: the line "Then it tells you what to fix." with one report item under it (Testing 3/5, "You found the empty list only once you were asked. Try the edge cases before you run.", and the cited moment 04:12 "Oh. It crashes."), built up a beat at a time
  why: Saaz wanted a different visual there, since the next scene is also a black background

2026-12-26 rejected: the report card in the launch video's feedback bar (area, score, a sentence of feedback and a quoted moment). Saaz: far too much to read in two seconds; he wants a visual that needs no reading. Options offered, none picked yet: score bars with one short one lit, the room rewinding to the bug with a circle drawn on it, a timeline with one marked moment
2026-12-26 decision: the feedback bar of the launch-video cut (`/animatic-3`) shows six score bars rising on the beat under "Then it tells you what to fix."; five stand tall in ink, the fourth stops short and turns indigo with the one label "Testing". Saaz picked it over the rewind and timeline ideas
  replaces: 2026-12-26 decision: the feedback bar of the launch-video cut (`/animatic-3`) is now on paper, not black (the report card part)

2026-12-26 finding: in `/animatic-3` the feedback bar now has three pictures to compare: score bars (default), the room rewound to the bug with a circle drawn round it (`?after=2`), and a row of ticks with one flagged (`?after=3`). The marked area is labelled "Edge cases", not "Testing" (Saaz asked for that; it is not one of the app's six scoring area names). Saaz has not picked one. On the end card the closing line no longer jumps up when the logo row appears, and the smoke is running before the final beat so it fades in on it

2026-12-26 decision: the launch-video cut (`/animatic-3`) gains a bar and is now 12 bars, about 23 seconds. New bar 11: "Used to get offers from" then Stripe, Amazon, Microsoft, one a beat, under the closing line while the beat still runs; the held chord, smoke, Bridge logo, "Free. No sign-in." and bridge-jobs.com land after it and end the video
  why: Saaz wanted the offers line in the video, one company per beat, with the end sound last. The address is the old site's; the app is still not deployed there
2026-12-26 finding: also in `/animatic-3`: line 3 turns red with "IndexError" when the person says it crashes; in bar 4 the camera spends two beats on the board while Bridge writes `intervals = []` there, so "It writes." points at something seen. No time was added for either
2026-12-26 ask (Saaz): the offers line says Bridge was used to get those offers; it must be true of the founders before the video is public. Also needed: a five-second webcam clip and the person's own voice for bars 5 to 7
2026-12-26 finding: the board shot in bar 4 of `/animatic-3` now gets three beats, not two (one beat on the room, then the board: two beats of writing and a one-beat hold). Saaz found two beats slightly too fast
2026-12-26 finding: ending of `/animatic-3` retimed at Saaz's ask (less time on the text, more on the companies): the closing line lands in two beats, then Stripe, Amazon and Microsoft get two beats each, then the chord. Same length
2026-12-26 finding: ending of `/animatic-3` retimed again at Saaz's ask: the three companies land one a beat, the same pace as "It talks. It reads. It writes.", after two beats for the closing line and two for "Used to get offers from", with one beat held before the chord
2026-12-26 finding: Saaz found the one-company-a-beat ending off beat, with too long a pause before Stripe. The ending of `/animatic-3` is now one bar: the closing line on beat 1, Stripe, Amazon, Microsoft on beats 2, 3, 4 (the label arrives with Stripe), then the chord. The cut is back to 11 bars, about 21 seconds
  replaces: 2026-12-26 decision: the launch-video cut (`/animatic-3`) gains a bar and is now 12 bars (the length and the separate offers bar)
2026-12-26 rejected: squeezing the launch video's closing line and the three companies into one bar. Saaz: the headline must build at the same rate as every other headline. `/animatic-3` is back to 12 bars: the line builds two words a beat over a bar, then "Used to get offers from" and Stripe, Amazon, Microsoft one a beat, straight into the chord. The address is yellow
2026-12-26 finding: Saaz felt pauses at the ends of bars 7 and 8 of `/animatic-3`. The timing had not changed; both were held beats with nothing moving. Each now has a camera move: the last beat of bar 7 drops to the test bar ("12 of 12 passed"), and the last beat of bar 8 pulls back to the whole room. Also, Bridge's bubble now clears a beat earlier so it no longer covers the crash on line 3
2026-12-26 leaning: Saaz finds bar 4 of `/animatic-3` too busy (two camera cuts, speech and fast board typing at once) and the ending long at a third of the 23 seconds. Claude recommends: keep bar 4 on one wider shot with a single line typed on the board, and drop the separate offers bar by landing the three logos with the end card on the chord (back to about 21 seconds). Not decided

2026-12-26 decision: in `/animatic-3`, bar 4 is one shot (no cut to the board and back): the frame eases back to hold the code and the board together while Bridge speaks, and Bridge writes one line, `intervals = []`, slowly. The separate offers bar is gone: "Used to get offers from" with the three logos lands with the end card on the chord. The cut is 11 bars, about 21 seconds
  why: Saaz found bar 4 too busy and the ending too long at a third of the video
  replaces: 2026-12-26 rejected: squeezing the launch video's closing line and the three companies into one bar (the 12-bar length and the separate offers bar it restored)
2026-12-26 finding: `/animatic-3` has a Full button in its transport bar that plays the cut full screen with the bar hidden (space plays and stops, Esc leaves)
2026-12-26 finding: research on faces in video and ads, looked up for the launch video. Supported: faces draw attention quickly (eye-tracking on banner ads, 2014 and 2017); Instagram photos with a face got 38% more likes (Georgia Tech and Yahoo Labs, 1.1 million photos, 2014); a relatable person in the opening seconds of TikTok ads helped brand perception (Vidmob, 1,678 ads); a face looking at the product, not the viewer, sends attention to the product. Not supported: that a face always beats no face; the hook matters more, and later studies of lecture videos found no overall engagement gain. So the person in bars 5 to 7 is worth trying and testing, not a certainty
2026-12-26 rejected: the camera move to the test bar ("12 of 12 passed") on the last beat of bar 7 in `/animatic-3`. Saaz: too much moving. Removed; the green line holds for the two beats as before
2026-12-26 rejected: the pull-back to the whole room on the last beat of bar 8 in `/animatic-3`, removed at Saaz's ask along with the test-bar move. Both held beats are still holds. Claude had added the two moves unasked after Saaz pointed out the pauses
2026-12-26 decision: the pull-back to the whole room on the last beat of bar 8 in `/animatic-3` is back in, at Saaz's ask after seeing the cut without it. The test-bar move at the end of bar 7 stays out
  replaces: 2026-12-26 rejected: the pull-back to the whole room on the last beat of bar 8
2026-12-26 finding: research on short launch videos is written up in `docs/launch-video-research.md` with how the `/animatic-3` cut got here. Main points: 21 seconds is a sound length (a controlled test found shorter cuts are finished more but clicked less); the cut follows the advice on real interface, felt pain first and on-screen text; the one gap is that the Bridge name does not appear until the last bar; a separate cut of 15 seconds or less is advised for promoted posts
2026-12-26 decision: the opening caption of `/animatic-3` carries the Bridge logo and name, small, above "Coding interview coming up?", so the brand is on screen in the first two seconds
  why: the research found brand and message in the first five seconds helps; the name was not shown until the last bar

2026-12-26 finding: Saaz's local `main` is pulled to a730005 with the uncommitted app screens merged on top; `npm run check` passes (179 server tests, build). Still uncommitted, not pushed. Only `History.tsx` conflicted: it keeps the new header and problem name, with Aditya's wording (no mention of recordings). Browser tests not run; `setup:voice` not rerun yet
2026-12-26 finding: Saaz's now page had gone stale (dated 2026-12-24, four asks Aditya had already answered) because each of Saaz's chats patches only its own line and nothing closes an ask when the other person answers it. Rewritten short. A fix is offered, not built: have the daily run or the session-start hook flag asks the other person's feed has answered
2026-12-26 finding: the Meta and Toluna study cited for the launch video is small and second-hand (about 100 short-form ads, 100 viewers each, Germany, UK, Italy, Turkey; known only from a Toluna blog post about a podcast). Besides brand and message in the first five seconds (1.7 times), it found branding repeated through the ad beat a single end-frame logo (1.8 times) and that direct-to-camera, less polished ads beat polished ones (no number). The last one cuts against the polished `/animatic-3` cut and supports filming Saaz plainly
2026-12-26 leaning: Saaz thinks the Bridge logo and name added to the opening caption of `/animatic-3` make it less clean and add little. Claude agrees and recommends removing it: the room's own "Bridge" tag and the labelled speech bubble show the name by bar 4. Awaiting Saaz's word
2026-12-26 finding: final play-through of `/animatic-3` (11 bars, about 21 seconds) showed every scene as intended. Left before it is finished: Saaz on camera for bars 5 to 7, and the three pre-release checks (offers line, track licence, address)

2026-12-26 finding: a page on who keeps each shared file current is at `docs/shared-notes-owners.html`. Main point: the daily run backs up the task list and decision list, but now pages have no backstop and break for anyone running several chats (each edits only its own bullet; nothing closes an ask once the other person answers it; the 25-line rule has no check)
  why it matters: Aditya's AI reads Saaz's now page first, and it was two days stale with four answered asks
2026-12-26 leaning: Claude recommends splitting the now page into one section per chat's thread, having `ctx.sh` warn when the page passes 25 lines or its date is older than the newest feed note, and adding a rule that any chat deletes an ask the other person has answered. Having the daily run rebuild now pages is the stronger fix but reverses Aditya's "never edits now pages" rule. Saaz has not decided
2026-12-26 ask: Aditya, the daily run's instructions live only in your Claude account. Can you save them in `.ctx/state/prompts/` so Saaz can read and change them? Also: its first run appended to your feed though its rule says it never edits feeds, and `feed/aditheawesome.md` and `now/aditheawesome.md` are leftovers from 2026-12-22 that every chat still prints at start
2026-12-26 rejected: the Bridge logo and name in the opening caption of `/animatic-3`. Saaz: it adds little and looks less clean. Removed; the caption is the question alone again
  replaces: 2026-12-26 decision: the opening caption of `/animatic-3` carries the Bridge logo and name
2026-12-26 finding: Saaz is interning at Stripe as a software engineer, so the Stripe logo in "Used to get offers from" (landing page and launch video) is true of a founder. Amazon and Microsoft are still to be confirmed before either is public
2026-12-26 finding: everything uncommitted on Saaz's `main` is committed and pushed at Saaz's ask: d950deb (launch video cuts and their clips) and b4d6fb9 (the rebuilt app screens, `GET /api/problems`). `npm run check` passed first; browser tests not run. `apps/web/public/animatic/` holds generated voice clips and an unlicensed generated track and must be removed before any deploy
2026-12-26 finding: the launch video and the landing page share look and voice but differ in three places: the page's hero line is "Interviews are out loud. Your practice isn't." and the video's are "You can practise alone. But an interview talks back." and "Say it out loud before it counts."; the page's example is Merge Slots with "Look at line 7... ends at 3 and the next starts at 3", the video's is Merge Bookings with the empty list; the page's backdrop is the dusk mountains, the video ends on the smoke. The video spells "practise", the page "practice"

2026-12-26 decision: the now page has one section per thread of work (`## App screens`, `## Launch video`...), and a chat rewrites only its own section. `## Asks` and the code line belong to every chat. Limit is now 40 lines and 3,500 characters, not 25 lines. Saaz asked for it to be built
  why: Saaz runs several chats at once and each knew only its own part, so nobody rewrote the whole page
  rejected for now: the daily run rebuilding now pages (Claude's option; it reverses Aditya's rule and lags a day). Aditya's call
  replaces: 2026-12-19 decision: each person gets a `now/<name>.md` page (its single-block format and the 25-line limit)
2026-12-26 decision: when a note from the other person answers an open ask on your person's now page, any chat deletes that ask at once, whatever it is working on. In the README and in the message that delivers new notes
2026-12-26 finding: `scripts/ctx.sh` now warns when your own now page is over the limit, has no `Updated:` line, or is dated before your newest feed note, on every message and at session start. 17 script tests pass (4 new). Uncommitted on Saaz's `main`; Aditya's chats get the checks once it is pushed. The README rules are live now. `docs/shared-notes-owners.html` is updated with a plain walkthrough and what was built
  replaces: 2026-12-26 leaning: Claude recommends splitting the now page into one section per chat's thread
2026-12-26 finding: correction to the brand comparison: the landing page does close on "Say it out loud before it counts.", the same line the launch video ends on, so the headlines are consistent (page opens on "Interviews are out loud. Your practice isn't.", both end on the same line)
2026-12-26 leaning: Saaz wants one example across the landing page and the launch video. Claude recommends not moving the page to the video's empty-list bug: the page's touching-slots example carries the whiteboard drawing and four recorded clips, and an empty list gives nothing to draw. Cheaper: keep both bugs (two edge cases of the same problem) and give them one problem name. Not decided
2026-12-26 decision: the landing page's example is renamed from Merge Slots to Merge Bookings, with `merge_intervals(intervals)` and "booking" in the prose, so the page, the app and the launch video name one problem. The two bugs stay different: touching bookings on the page, the empty list in the video. Done in `Landing.tsx` and `landing/code.tsx`, uncommitted
  why: Saaz wanted the examples consolidated; moving either bug would lose the page's whiteboard drawing or the video's two-second read
  cost: the recorded clip `apps/web/public/landing/exchange-9.mp3` still says "One slot ends at 3" while its caption now says "booking". Re-record it
  replaces: 2026-12-26 leaning: Saaz wants one example across the landing page and the launch video
2026-12-26 finding: the launch video's "practise" is now "practice", matching the landing page. Uncommitted
2026-12-26 finding: a brand board is at `docs/brand-board.html`. Claude's view of the colours: the warm paper and ink and the single accent are the strongest part; the accent `#4f46e5` is Tailwind's stock indigo, the most common accent in software sites, so it is the one generic choice; the launch video's yellow address and red crash line are outside the palette
2026-12-26 leaning: Saaz wants to try replacing the stock indigo accent. Six candidates are drawn in `docs/brand-accent-options.html`. Claude recommends dusk violet `#5b3fd0` (keeps every meaning the indigo has, ties to the dusk backdrop) with ultramarine `#2536d9` second; ember and marker yellow are bolder but clash with the red and green the app uses for errors and passes. Not decided; contrast not measured and past decisions on the accent not searched, because the disk was full
2026-12-26 finding: Saaz's Mac ran out of disk space on 2026-12-26 during this session; shell commands could not start until space is freed
2026-12-26 leaning: Saaz asked to try a lime accent like Ramp's. A mood board is at `docs/brand-lime-board.html`. Claude's view: lime on ink and paper is far more distinctive than any indigo and would replace the video's one-off yellow, but it only works as a fill or highlight with ink text, never as text on paper, so labels and links need ink or a second tone; it also sits near the pass green, and it is strongly associated with Ramp. Not decided
2026-12-26 leaning: Saaz likes the lime board ("kinda nice", "more close to collegiate") and asked for more directions. Five are drawn in `docs/brand-directions.html`: Highlighter (lime), Varsity (navy, cream, gold, a serif), Blue book (ink blue, red pen, ruled paper), Dusk (violet and pink), Chalkboard (dark green, chalk yellow). Claude recommends Highlighter with one thing borrowed from Varsity, a serif for headings, over full Varsity, which reads as a university and not a product. Not decided
2026-12-26 finding: `docs/brand-lime-board.html` now has a headline switch between the site's sans (Inter) and a try-out serif (Fraunces), at Saaz's ask, so lime with a serif can be compared against lime with the current type
2026-12-27 leaning: Saaz leans towards acid lime (`#dff23c`) as the accent in place of indigo. Claude agrees: the audience is students, who mostly won't link it to Ramp, and it is the most distinctive option. Conditions: lime is a fill or highlight only, with ink text on it (about 13:1 against ink, about 1.2:1 against paper, by Claude's calculation), headlines stay sans, and the dusk backdrop needs checking next to it. Not decided, nothing changed in code

2026-12-27 finding: the now-page checks and the close-answered-asks message are committed on Saaz's local `main` (d7cf35f), not pushed. 17 script tests pass
2026-12-27 finding: acid lime (`#dff23c`) is tried out on the video (`AnimaticThree.tsx`) and the landing page (`Landing.tsx`, `Walkthrough.tsx`, `hero-visual.css`, `memory-preview.css`), uncommitted on `main`, at Saaz's ask "not finalized I just want to see what it would look like". Lime is used only as a fill (bubbles, highlighted code line, headline highlight on "out loud.", the example button, labels); every indigo text or thin mark became ink. The app's own `--color-accent` in `styles.css` is unchanged, so app screens are still indigo. A photo mood board is at `docs/brand-mood-board.html`
  not checked: phone width, the feedback scenes of the video in motion, a full play-through with sound
  also: the violet dusk and pink smoke backdrops are unchanged and are the weakest fit with lime
2026-12-27 finding: the lime try-out is now a layer over the indigo, switched by a button: "Accent: lime/indigo" at the bottom left of the landing page and "Lime/Indigo" in the video's control bar. Lime rules sit under `:where(.lime)` or `.lime` in each stylesheet; the hook is `apps/web/src/pages/landing/accent.ts`. Uncommitted on `main`. The switch is for comparing only and must come out when a palette is chosen
  replaces: 2026-12-27 finding: acid lime (`#dff23c`) is tried out on the video (how it is built only; the rest holds)
2026-12-27 leaning: Saaz likes the lime video and the highlighted "out loud." in the hero, and doubts the mountain backdrop now. Claude agrees the page has one colour family too many with lime: recommends keeping the pale fog at the top and the dark end section, and replacing the violet and pink dusk mountains behind the demo with something neutral. Not decided
2026-12-27 leaning: Saaz strongly prefers the lime ("i hella fw the lime"). Two matching mood boards now describe each branding's vibe: `docs/brand-mood-board.html` (lime: a highlighter on the one line that matters; young, fast, direct) and `docs/brand-mood-board-indigo.html` (indigo: a quiet room at dusk; calm, serious, atmospheric). Still a try-out in the code, uncommitted
2026-12-27 finding: in lime mode the landing page no longer shows the violet backdrops: the scroll demo sits on ink and the feedback section on warm grey (`Landing.tsx`, under `:where(.lime)`). The hero fog and the dark end section are unchanged
2026-12-27 leaning: Saaz is considering removing the landing page's scroll demo section (`s-twice`, 310vh tall): "it makes u scroll hella for the demo and i feel like we dont need all that just to convey what we do". He also notes the page will grow, since the roadmap adds other interview types. Claude recommends replacing it with a short, one-screen section and offered options. Not decided, nothing removed
2026-12-27 decision: as a try-out, the launch video replaces the landing page's scroll demo when the accent switch is on lime (Saaz: "Use the launch video"). Indigo still shows the old scroll demo, so the switch compares the old page with the new one. The page is about a fifth shorter (10,034 to 7,962 px at 1440 wide). Uncommitted on `main`
  how: `AnimaticThree.tsx` exports `LaunchVideo`, the same cut without the editing controls or the "clip to film" notes; `Landing.tsx` loads it only when needed. The hero button reads "Watch the 21-second video" and plays it
  rejected: three stills side by side, an interview-types row, a comparison table, no section at all (Claude's other options; Saaz picked the video)
  also: the landing page now depends on `apps/web/public/animatic/` (generated voices, unlicensed track), which must not be deployed. Before this ships the video needs licensed sound and Amazon and Microsoft confirmed
2026-12-27 leaning: Saaz still finds the landing page has too many colours. Claude's count for lime mode: paper, ink, lime and pass green are wanted; the extras are the grey-violet hero fog, the pink smoke at the end, four syntax colours in the code (purple, blue, teal, grey) and violet-tinted and blue-tinted greys in the text. Claude recommends making all of those neutral. Not decided
2026-12-27 finding: Saaz found the lime landing page flat once the video replaced the scroll demo ("we move from text video to the flat where struggle scene"). Changed in lime mode, uncommitted: the video sits on a dark, full-width stage with the smoke behind it, and the feedback section's rounded top slides over it again; the feedback backdrop is back in grey
2026-12-27 leaning: Saaz called the smoke "iconic" and asked to try it in lime. It is now lime in lime mode on the video stage, the page's end section and the video's end card (the pink smoke in grey, multiplied by `#dff23c`; no change to the shader). Claude thinks it is the best-looking part of the lime page. Not decided
  also: still indigo in lime mode: the ridge drawing beside "An interviewer that remembers you" (`VoiceRidge.tsx`), the code colouring and the hero fog
2026-12-27 rejected: lime smoke (Saaz asked to try it, then: "i dont like that the ending has a whole tint of green, i like the prev better"). The page ending and the video's end card are back to the original pink smoke. Saaz also does not want the smoke used twice on the page, so the video's dark stage has no smoke now; what goes behind it is open
  replaces: 2026-12-27 leaning: Saaz called the smoke "iconic" and asked to try it in lime
2026-12-27 leaning: Saaz asks whether a video alone is the right way to explain the product, and whether the page also needs a normal "how it works" for people who will not watch. Claude recommends a three-step "how it works" section as the main explanation, with the video as an optional play inside it. Not decided
2026-12-27 finding: Saaz confirms the offers line for the launch video and landing page: Stripe is his, Amazon and Microsoft are Aditya's. He is also fine with the generated ElevenLabs track and voices as they are (the licence was not looked up), and will repoint bridge-jobs.com at the app himself. Left on the video: film Saaz for bars 5 to 7, pick lime or indigo (he leans lime and wants to see both once more), then an mp4 export, which does not exist yet
  replaces: 2026-12-26 finding: Saaz is interning at Stripe as a software engineer (the part saying Amazon and Microsoft are still to be confirmed)
2026-12-27 ask (Aditya): the launch video and landing page will say "Used to get offers from" Stripe, Amazon, Microsoft, with Amazon and Microsoft being yours per Saaz. Say so if either is wrong before it goes public
2026-12-27 next: Saaz films himself for bars 5 to 7 of `/animatic-3` (iPhone as the Mac's camera, AirPods to hear the cut, one take of about 8 seconds) and drops the file in `apps/web/public/animatic/`; Claude then puts it in the tile and builds the export
2026-12-27 decision: in lime mode the landing page explains the product with a three-step "How it works" section (pick a problem, talk it through, see what to fix), each step with a small still; the launch video is no longer a section and opens over the page from a "Watch it in 21 seconds" button there and from the hero (Saaz: "Build how it works"). Uncommitted on `main`
  why: most visitors will not press play on a video with sound, and three steps still hold when other interview types arrive
  rejected: the video as its own section on a dark stage (Saaz found the page flat, and a video alone does not explain the steps)
  replaces: 2026-12-27 decision: as a try-out, the launch video replaces the landing page's scroll demo

2026-12-27 finding: `/animatic-3` has two fallbacks for bars 5 to 7 in case Saaz's filmed clip does not work out, picked in the transport bar or by address: `?you=voice` (a small "You" tile with a level meter that moves while the person speaks, as on a call with the camera off) and `?you=none` (no tile, spoken lines only, which is what the landing page's embedded cut already shows). Default is still the filmed-clip tile. Uncommitted on `main`
  why: Saaz asked for alternatives before filming. Options not built because they need his material: a still frame from a take with his real voice over it, hands-on-keyboard footage with no face, or his voice recorded alone for the voice tile
  rejected: a generated video of a person (the AI's own call: it would look AI-generated, which Saaz has ruled out for designs)
2026-12-27 finding: Saaz filmed four takes for bars 5 to 7 of the launch video (three on the iPhone, one on the webcam). All four are in `/animatic-3`, switched with the T1 to T4 buttons in its control bar or `?take=N` (T0 is the old "clip to film" note; take 1 is the default until he picks). Each is cut out of its background on the Mac (Apple's person outline), centred, on a plain warm backdrop (`#e4dfd2`), trimmed so "I need to check for that first." lands on bar 6, with his own two lines replacing the generated voice. Files: `apps/web/public/animatic/you-N.mp4`, `you-N-a.mp3`, `you-N-b.mp3`. The tile now also shows in the embedded cut. Uncommitted on `main`
  not checked: the sound (Claude cannot hear it; the lines were cut by loudness, so a word could be clipped), and which take is best
  note: the clips show Saaz's face; committing `apps/web/public/animatic/` puts them in the repo
2026-12-27 next: Saaz watches the four takes in `/animatic-3` and picks one (or reshoots); then the take switch and the generated person voices come out, and the mp4 export gets built

2026-12-27 decision: the launch video's no-clip fallback is one mode: the generated voice speaks the person's two lines and a small "You" tile with a level meter stands for the candidate (`/animatic-3?you=voice`; `?you=none` means the same; "No clip" in the control bar). It ignores the filmed takes' sound. Uncommitted on `main`
  why: Saaz: with no clip, use the generated voice and keep the visual that shows there is a person
  replaces: 2026-12-27 finding: `/animatic-3` has two fallbacks for bars 5 to 7
2026-12-27 finding: Saaz found his recorded voice in the launch video's takes unclear. At his ask the two lines of each take were run through ElevenLabs Voice Isolator (about 6 seconds a take, through the API with the key in `apps/server/.env`), then levelled with headroom so the video's voice boost cannot clip them. Same file names (`you-N-a.mp3`, `you-N-b.mp3`). Whether it now sounds good is his to judge; Claude cannot hear it
2026-12-27 finding: in `/animatic-3` the filmed tile now fades out as the fix goes green (gone by beat 26.2, about a second before bar 7 ends), at Saaz's ask: he looked awkward left smiling there. Saaz says the takes look better after the voice clean-up. Uncommitted

2026-12-27 leaning: Saaz feels the launch video's no-clip version (`/animatic-3?you=voice`, the "You" tile with a meter) looks slightly more professional than the one with his filmed take. Not decided
  note: the AI agrees and suggested a third option, not built: the meter tile with Saaz's own cleaned-up voice from a take in place of the generated voice
2026-12-27 finding: the four filmed takes in `/animatic-3` are regraded at Saaz's ask (brighter, the yellow cast from his wall cooled, light skin smoothing, a little sharpening); same files `you-N.mp4`. Uncommitted
2026-12-27 finding: Saaz found the first regrade of his filmed takes too mild ("make me look a lot better"). The four takes in `/animatic-3` now have a studio-style retouch: tighter head-and-shoulders framing, brighter and more contrasty face light, stronger skin smoothing, a softly lit backdrop and a faint shadow behind him. Same files `you-N.mp4`. Uncommitted
  replaces: 2026-12-27 finding: the four filmed takes in `/animatic-3` are regraded

2026-12-27 rejected: Saaz's own voice in the launch video's no-clip version (raised by the AI)
  why: Saaz: his recorded voice is what makes the cut look unprofessional. The generated voice stays in the no-clip version
2026-12-27 leaning: Saaz likes take 3 best of his four filmed takes "right now". It is the default in `/animatic-3` (the T1 to T4 switch stays until he says it is final), warmed to match the others, and moved 0.15 seconds later so "Oh. It crashes." starts just after the line turns red, not just before. Uncommitted
2026-12-27 decision: the three cards in the lime landing page's "How it works" section are what the interviewer does in the video: it reads your code as you write it, it talks to you, it writes on the board. Improvement over time is left to the feedback section below (Saaz). Uncommitted on `main`
  rejected: "Pick a problem" as a step (Saaz: a waste of space); "See what to fix" as a step (the next section covers it)
  replaces: 2026-12-27 decision: in lime mode the landing page explains the product with a three-step (only the three steps; the section and the video button stand)
2026-12-27 finding: Saaz says the lime landing page's "How it works" (heading, three equal cards, 01 to 03) looks AI-generated, and that the whole page is becoming flat and AI-looking. Claude agrees: the lime try-out removed the page's two crafted pieces (the mountains and the scroll demo) and put a stock layout in their place. Claude proposes one large working interview screen with the three verbs beside it, each making the screen do that thing, in place of the cards. Not decided; the cards are still in the uncommitted code
2026-12-27 finding: Saaz filmed three more takes (webcam), so `/animatic-3` has seven: T1 to T7 in the control bar or `?take=N`, take 3 still the default. He found the retouch made his skin pale, so all seven are regraded with less brightening and richer, warmer skin; take 3 also has its pink tint corrected. The new takes' voices went through Voice Isolator like the others. Uncommitted
  replaces: 2026-12-27 finding: Saaz found the first regrade of his filmed takes too mild (the grade only; the framing and backdrop stand)
2026-12-27 decision: the lime landing page's "How it works" is one working interview screen with three big lines beside it (It reads. It talks. It writes.); each line makes the screen do that thing, and it goes through them by itself (Saaz: "Build the screen"). The screen is the video's own interview room, exported from `AnimaticThree.tsx` as `LiveRoom`. Uncommitted on `main`
  rejected: three equal cards numbered 01 to 03 (Saaz: looks AI-generated and flat)
  replaces: 2026-12-27 decision: the three cards in the lime landing page's "How it works" section
2026-12-27 decision: the launch video has no filmed clip of Saaz. After seven takes and several rounds of editing he said "this is all going terribly, no video". `/animatic-3` now defaults to the no-clip version (the generated voice for the person's two lines and the small "You" tile with a level meter); `?you=clip` still shows the takes, which are left on disk in `apps/web/public/animatic/you-*` until he says to delete them. In no-clip mode the two lines are back on beats 17 and 21 (they had been following take 3's timing). Uncommitted
  why: Saaz did not like how he looked or how the edits turned out
  replaces: 2026-12-27 leaning: Saaz likes take 3 best of his four filmed takes
2026-12-27 next: Saaz picks lime or indigo; then the try-out switches come out of `/animatic-3` and the mp4 export gets built
2026-12-27 finding: at Saaz's ask the seven filmed takes and their audio are deleted from `apps/web/public/animatic/` (they were never committed), and the take switch, the filmed tile and their timing are out of `AnimaticThree.tsx`. `/animatic-3` plays the no-clip version; "Clip" in the control bar only shows the old "clip to film" note. His original recordings are still in his Downloads folder. Uncommitted
2026-12-27 decision: the lime landing page goes back to the original layout: hero haze, the mountains with the scroll demo, the lilac feedback section, the smoke ending. Lime now only changes the accent (highlights, buttons, bubble). Saaz: the dark "How it works" screen looked bad, "sideways", not immersive and AI-made, and the mountains with the scroll effect "looked wayy better". The launch video is off the landing page again. Uncommitted on `main`
  rejected: every replacement for the scroll demo tried on 2026-12-27 (Claude's builds, at Saaz's asks): the video as a section, a dark video stage, three numbered cards, one tilted working screen with three lines; also an early dark section, and dropping the mountains
  replaces: 2026-12-27 decision: the lime landing page's "How it works" is one working interview screen
  also: how to explain the product to someone who will not scroll or watch is still unanswered; so is Saaz's "too many colours", which the mountains bring back
2026-12-27 decision: in lime mode the landing page keeps the mountains, but the step-by-step scroll demo on them is replaced by the launch video, one screen tall, under the line "An interview talks back." (Saaz: "something like this except we dont go through a demo example, and i still want to keep the demo video on our site"). The hero button plays it. Indigo mode still has the full scroll demo. Uncommitted on `main`
  replaces: 2026-12-27 decision: the lime landing page goes back to the original layout (only the scroll demo and the video; the haze, lilac feedback section and smoke stand)
2026-12-27 finding: Saaz did not mean the video alone on the mountains: he wants a scroll animation there that explains the product (not a worked example), with the video linked from it. Built in lime mode, uncommitted: the mountains pin while you scroll, the interview room shows three things in turn (reads your code, asks out loud, writes on the board), and the fourth stop turns that same screen into the launch video. Two layouts to compare with a "Scene" switch beside the accent switch: centred (line above the screen) and side by side (line left, screen right). Not chosen
  replaces: 2026-12-27 decision: in lime mode the landing page keeps the mountains, but the step-by-step scroll demo on them is replaced by the launch video
2026-12-27 finding: Saaz said the lime landing page's scroll scene was in the right direction but too slow and showed too little motion, and suggested going full screen as you scroll. Rebuilt, uncommitted: the scene is about a fifth shorter (270vh), the interview screen starts at a little over half size on the mountains and grows with the scroll until it fills the window, the camera moves continuously with the scroll (in on the code, back for the question, in on the board), each line is a large lime caption at the bottom left, and at full size the screen is the launch video. The side-by-side layout and the "Scene" switch are removed. Not yet judged by Saaz
2026-12-27 rejected: the camera moving around inside the interview screen during the lime landing page's scroll scene (Claude's build; Saaz: "it moves around too much around the screen"). The screen now stays whole and still: it only grows to full screen with the scroll, while the line lights up, the question appears and the board gets written in place. Uncommitted
2026-12-27 finding: Saaz says the lime landing page's scroll scene "is looking good", but its ending was abrupt (full screen, then the next section). Changed, uncommitted: the screen reaches full size earlier, holds as the video, then settles back into a rounded card with the mountains around it, so the feedback section slides in over the mountains as on the original page
2026-12-27 finding: the launch video can now be exported: `node scripts/export-video.mjs exports/launch-video.mp4` (dev server running, ffmpeg and Google Chrome installed) writes a 1920 by 1080 mp4 at 60 frames a second with sound. It opens `/animatic-3?export`, steps the page's clock one frame at a time (so nothing drops or drifts), and the page renders its own sound offline. `exports/` is git-ignored. Saaz asked for the export with the cut as it is: lime, no filmed clip, generated voices. Uncommitted
2026-12-27 finding: in the lime landing page's scroll scene, the full-size screen used to cut to the video's zoomed-in opening still, which Saaz found jarring. Now the interview room stays on screen as it is at full size with a "Watch it happen" play button over it, and the video takes over only once play is pressed. Uncommitted
2026-12-27 leaning: Saaz asked to see the landing page's problem cards dark again. In lime mode they are now near-black with white text, a hairline edge and the answer on a lime highlight (no glow, glass pill or coloured dot, which he rejected on 2026-12-24); indigo mode keeps the white cards, so the accent switch compares the two. Not decided. Uncommitted
2026-12-27 leaning: Saaz likes the dark problem cards "a little better for now" and wants the lime highlight on the company name, not the answer. Done in lime mode, uncommitted. Note: the company names on the cards are still random placeholders, so the highlight now draws the eye to a claim that is not true yet
2026-12-27 leaning: Saaz found the lime highlight looks better at the bottom of the dark problem cards than at the top, and suggested moving the company tag there and making it smaller. Done in lime mode: the company is a small lime tag at the foot of each card, under the example; the difficulty label sits alone at the top. Not decided. Uncommitted
  replaces: 2026-12-27 leaning: Saaz likes the dark problem cards "a little better for now" and wants the lime highlight on the company name
2026-12-27 finding: a 15-second cut of the launch video now exists as `/animatic-3?short` (14.5 s): it drops bars 2 and 3 (the two set-up lines), bar 6 (the person's "I need to check for that first") and bar 8 ("It talks. It reads. It writes."), and holds the end card for 2 beats, not 4. Export with `node scripts/export-video.mjs exports/launch-video-15s.mp4 --query short`. Saaz has not judged it yet. Also fixed: the first export's lime looked yellow and dull because the mp4 carried no colour labels; the script now writes BT.709. Uncommitted
2026-12-27 finding: Saaz asked to push everything. `main` is pushed to GitHub at 72cb911 (`npm run check` passed): 7da9db8 adds the video export script, 72cb911 the lime try-out on the landing page and launch video (accent switch, the scroll scene that grows to full screen, dark problem cards, the 15-second cut). The d7cf35f `ctx.sh` checks went up with it. Still try-outs, not decisions: the accent switch must come out before shipping, and the landing page now loads the launch video and its generated voices from `apps/web/public/animatic/`, so that folder's "must not deploy as it is" matters more
2026-12-27 finding: feedback Saaz got on the launch video: it is not clear that two people are talking to each other (both generated voices are men: "Eric" asks, "Will" answers). Trying a woman's voice for the candidate: `/animatic-3?voice=1` to `4` (Jessica, Sarah, Laura, Matilda; ElevenLabs premade voices, eleven_v4, clips `apps/web/public/animatic/person-crash-N.mp3` and `person-check-N.mp3`), with a switch in the control bar. Saaz has not picked one. The exported mp4s still have the man's voice. Uncommitted
2026-12-27 decision: the candidate in the launch video is a woman's voice, "Jessica" (ElevenLabs premade, eleven_v4), now the default; Saaz picked her from four after finding the first takes of "Oh, it crashes." too glum, so that line was redone as quick and lightly amused. Why: feedback that it was not clear two people were talking, both voices being men.
  replaces: candidate voice "Will" in the launch video
2026-12-27 decision: after a review of the launch video Saaz said the offers line is true and stays, and asked for the rest: the candidate's lines now show in a dark bubble as large as Bridge's lime one, from the opposite corner (it reads as two speakers with the sound off); the end card's "Free. No sign-in." and address are larger; in the 15-second cut the closing line lands twice as fast so the end card holds about 3 seconds; and there is an upright 1080 by 1920 version of the 15-second cut (`--query "short&tall" --size 1080x1920`) with "Practice coding interviews out loud." above the picture and "Free. No sign-in. bridge-jobs.com" below. Uncommitted
2026-12-27 rejected: the address on its own line at a much larger size on the end card. Saaz: "looks weird". It sits on the same line as "Free. No sign-in.", same size, in lime
2026-12-27 leaning: Saaz thinks short vertical video needs new material made for it, not a framed copy of the wide video; the upright export stays as a stopgap. The full wide video is the one he is finishing.
2026-12-27 finding: the launch video's sound peaked 0.6 dB over the maximum, which distorts when a site re-encodes it. The export script now limits it to 1 dB under; the three exports were fixed in place (about -14.4 LUFS, which is what feeds normalise to). Left in the full video after review, not fixed: the first two seconds are pale and small; the "It talks." shot crops into stray code fragments; the feedback bars carry no labels; the "You" tile repeats the new bubble's label.
2026-12-27 decision: in lime mode the landing hero no longer uses dark green for the interviewer's voice or the answered line (Saaz asked whether it fought the lime; Claude agreed and he said to change it). Those are ink and lime; green is left only on the passed tests. Uncommitted
2026-12-27 finding: in lime mode, text selected on the landing page is lime, and ink on lime elements (Saaz's idea). Uncommitted
2026-12-27 decision: the landing page plays the exported launch video file, not the live animation (Saaz: it looked cut off and differently proportioned; "make it identical to our final version we exported"). The page's copy is `apps/web/public/video/launch-video.mp4` (3 MB, 1080p, re-encoded from `exports/launch-video.mp4`). Whoever re-exports the video must re-encode that copy too, or the page shows the old cut: `ffmpeg -i exports/launch-video.mp4 -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 160k -movflags +faststart apps/web/public/video/launch-video.mp4`. The buttons still say "21 seconds"; the file runs 23. Uncommitted
2026-12-27 finding: the landing page's problems ring was reworked after Saaz compared it with fastlane.ai's again ("ours doesnt look as cool as theirs yet"). Uncommitted on `main` (`Landing.tsx` only), waiting on his verdict
  what changed: 48 cards (was 32) in three tiers, so the ring is packed and the wall is three rows that fill the screen (was two with empty bands); on the way in each card turns at its own moment and is thrown off its place, instead of all folding together; far cards are darker; inside the ring the sides are always a little out of focus, more while scrolling; the view leans towards the pointer; a "Drag to look around · click a problem to start" pill shows on the wall
  rejected: one full-screen blur layer with a see-through middle (`backdrop-filter` plus a mask). In the browser it blurred the whole scene, so the blur is per card
  open: the biggest gap left is that theirs are colour pictures on white and ours are near-black text cards on black. Claude did not change card colours (Saaz chose dark on 2026-12-27 and finds the page has too many colours)
  checked: every stage at 1211 wide and the ring and wall at phone width in the running app, in lime mode; types and lint. Not checked: indigo mode, smoothness at full frame rate (48 cards with live blur), `npm run check`, e2e
2026-12-27 leaning: in lime mode the problems ring now mixes card colours: of 48 cards, 10 are white and 6 are lime, the rest dark (Saaz: "Try mixed cards", after Claude said the gap left with fastlane.ai was colour). On a lime card the company tag is ink with lime text. Indigo mode is unchanged. Not decided. Uncommitted
  checked: ring, fly-in and wall at 1211 wide in the running app; types and lint
2026-12-27 rejected: lime cards in the landing page's problems ring (Saaz: "the lime cards are kinda throwing me off"). Removed; 10 of the 48 cards are still white among the dark ones, not decided. Uncommitted
  open: Saaz thinks fastlane.ai's ring looks better because its cards are images. Claude agrees and proposes a small drawing of each problem on its card (columns holding water, bookings as bars, a window sliding over a row) in ink, white and lime only. Not decided, not built
2026-12-27 leaning: four of the landing ring's problem cards now carry a small drawing of the problem in place of the sentence and example (Rainwater Wall, Merge Bookings, Window Peaks, Balanced Brackets), as a try-out for Saaz to judge before the rest are drawn (Saaz: "Draw a few"). Each drawing shows the card's own example, in the card's ink plus the accent. `ART` in `Landing.tsx`. Not decided. Uncommitted
  checked: three of the four seen in the wall at 1211 wide in lime mode (Window Peaks was out of view); types and lint. Not checked: indigo mode, phone width
2026-12-27 leaning: every card in the landing ring now carries a drawing of its problem in place of the sentence and code example: all 23 problems and follow-ups (Saaz: "Draw the rest"). Each is built from the card's own example (boxes with a window, bars, columns with water, arcs). On white cards the drawing is all ink, since lime lines were too faint there. `ART` in `Landing.tsx`. Not decided. Uncommitted
  replaces: 2026-12-27 leaning: four of the landing ring's problem cards now carry a small drawing
  note: the sentence and example no longer show on any card, so the unused `.r-say` and `.r-ex` markup and styles should be removed if the drawings stay
  checked: all 23 laid flat, and the ring and wall, at 1211 wide in lime mode; types and lint. Not checked: indigo mode, phone width, smoothness, `npm run check`
2026-12-27 finding: review of the lime landing page, desktop and phone (Saaz asked for an overall analysis). Broken on phones: in the scroll scene the interview screen is a small strip and the "Watch it happen" button runs off both edges. Still open before it ships: the untrue lines ("An interviewer that remembers you", "Thousands of problems", "Straight from past interviews", placeholder company names), the indigo ridge drawing and violet/pink backdrops that are the last non-lime colours, "21 seconds" on buttons for a 23-second file, the nav bar over the top of the full-screen video, and the accent switch. About 60% of the page's scroll length is the two pinned scenes
2026-12-27 finding: the lime landing page's scroll scene now works on phones (under 700px wide): the screen is a taller card that shows one part of the interview room per step (the code, the question, the board) and glides between them; the play button fits; the video plays letterboxed inside the card. Desktop is unchanged, with no camera moves. Also fixed: buttons say "23 seconds" (the file's length), and the nav bar hides while the video is playing. Left alone: the one-line footer, and the 10 white cards in the problems ring (another chat's try-out; Claude's view is all dark now that every card has a drawing). Uncommitted
2026-12-28 decision: every card in the landing page's problems ring is dark in lime mode; the 10 white cards are removed (Saaz: "Make them dark", after Claude said they looked like a different deck now that each card has a drawing). Uncommitted
  replaces: 2026-12-27 rejected: lime cards in the landing page's problems ring (the part saying 10 white cards remain, not decided)
2026-12-28 finding: the "Accent: lime" button is gone from the landing page (Saaz asked). The page still shows lime by default; the indigo styles and the switch on `/animatic-3` are still in the code, and a browser that had picked indigo keeps showing indigo with no way back on the landing page. Saaz has not said in words that lime is final. Uncommitted
2026-12-28 rejected: the larger end card in the launch video (bigger logo, "Free. No sign-in." and address at 60px in the headline's type, headline shrunk to 140px to fit). Saaz: it "looks more tacky now vs when it was smaller and more balanced". Back to the committed sizes: full-size headline, 54px logo, the free line and address small in mono capitals (address still lime, same line). The candidate's bubble and the faster 15-second ending are kept. The three exported mp4s still show the larger card until re-exported. Uncommitted
  replaces: 2026-12-27 decision: after a review of the launch video (only the part saying the end card's "Free. No sign-in." and address are larger)
2026-12-28 finding: Claude's review of the full launch video (`/animatic-3`, stills of every bar, sound not heard), given to Saaz, nothing changed yet. Main points: the fix has no visible payoff (the passed tests are off-screen in the fix shot, only the red line clears); the cropped lime "Interviewer on the call" chip and the "Bridge" pill collide in the top right of every close shot; "Bridge" and "You" are each labelled twice; the first second is an empty editor; the score bars have no labels except the short one. Saaz asked not to re-export until he has made tweaks
2026-12-28 rejected: opening the launch video on Bridge's interruption, dropping "Coding interview coming up?" and the two set-up lines. Saaz: that opening is confusing; the current one makes clear what the problem is and who it is for. The opening stays as it is.
2026-12-28 decision: Saaz's answers to the launch-video review, built in `/animatic-3`. The dark "Bridge" pill is gone; close shots show the room's own "Interviewer on the call" chip large in the top right, with the Bridge logo and voice bars that move while the interviewer speaks, and the question bubble hangs under it with no "Bridge" label. The pill is white with ink type (Saaz asked if the top right had too much lime; Claude agreed). The candidate's waveform tile is removed (Saaz: is it even needed; her bubble already says "You"). The first frame has two lines typed and "Coding interview coming up?" already up. The "After" label is removed. Uncommitted, not exported
  kept as they are (Saaz): the fix shot with no tests-passed moment, the candidate's bubble over the code, score bars without labels, the "It talks." crop
2026-12-28 finding: in the real spoken interview the status chip (`VoicePanel` in `components/interview/Live.tsx`) shows the Bridge logo in place of the dot once the call is live, and three moving bars while the interviewer speaks (`.chip-mark`, `.chip-bars` in `styles.css`). Saaz asked for the logo on that pill in the app as well as the video. Not seen live: it needs a real voice call. Uncommitted
2026-12-28 finding: full review of the landing page (lime, desktop 1440, tablet 768, phone 375; Saaz asked for an honest one). New since the 2026-12-27 review:
  - no social preview: `apps/web/index.html` has a title and description but no share image or `og:` tags, so a link posted with the launch video shows a bare URL
  - "Start an interview" starts an interview straight from the landing page; with the API down it only says "Something went wrong. Try again." Not tested end to end: the API returned 502 during the review
  - the page never says what happens after the click (microphone, 40 minutes, 3 a day) or who made it; the only place "40 minutes" appears is the last line
  - `/notes` opens with the dropped hiring pitch ("how companies can better identify people"), against the 2026-12-20 decision that Bridge is for candidates
  - the 48 problem cards cannot be reached by keyboard; reduced-motion is honoured only for small animations, not the two pinned scenes, the ring or the four shader backdrops
  - stray colours left in the hero card: green passed tests, an orange-brown "3/5" score; the ridge drawing in the feedback section is still indigo
  - holds up: the page at all three widths with no sideways scroll or console errors, the three feedback examples, the 404 page
2026-12-28 finding: the landing ring (`Finale` in `pages/landing/Landing.tsx`) was made smoother. Dragging now turns it by exactly how far the pointer moved (before, only the last mouse report in a frame counted, so a fast mouse turned it far less than a slow one), the idle turn pauses while it is held, and its speed no longer depends on the screen's frame rate. The loop writes transform, opacity and filter straight onto the ring, tilt, cards and faces; it no longer sets `--spin`, `--m`, `--mi`, `--b`, `--l`, `--o` on the section, which restyled all 48 cards every frame. Card placement is the `place()` function, not CSS. Frame rate not measured: the browser pane was in the background. Uncommitted.
2026-12-28 finding: the landing page now has a share preview. `apps/web/index.html` has `og:` and `twitter:card` tags; the picture is `apps/web/public/og.png` (1200 by 630), drawn in `docs/share-card.html` and rendered with headless Chrome (command in that file). The tags point at `https://bridge-jobs.com/`, the address on the video's end card: change them if the app ships somewhere else. Cannot be tested on X or LinkedIn until the site is live. Uncommitted
2026-12-28 finding: dragging the landing ring now works at every point of the scroll-in. The direction is set once, at the press, from which side of the ring the grabbed card is on, so the card under the pointer always goes with it (before, the direction faded through zero half way in, and a far-side card went against the pointer). Tested with made-up pointer events at the top, half way and in the wall. Uncommitted.
2026-12-28 decision: the end smoke stays exactly as it is, on the page and in the video (Saaz: "looks so sick"). Do not recolour or unify it.
2026-12-28 finding: two points in today's landing review were overstated, corrected after reading the code. The four backdrops are already one palette (`FRAG` in `pages/landing/Landing.tsx`: violet ridges with the smoke's pink), so they are left alone. Reduced motion was already honoured by the backdrops (also paused off screen), the ring, the word scrub and the hero; only the scroll scene `Tell` was missing, and it now keeps its screen one size.
  - built, lime only, uncommitted: hero tests and score in ink with lime dots (`hero-visual.css`), the ridge drawing in the feedback section in ink lines (`.lime .f-ridge path`). No green, orange or indigo is left in the hero card or that drawing
  - not seen: the reduced-motion scroll scene (the browser pane cannot switch that setting on)
2026-12-28 finding: efficiency pass over the landing page's motion (`pages/landing/Landing.tsx`), after the ring. `npm run check` passes; frame rate still not measured (the browser pane runs in the background). Uncommitted.
  - the scroll scene `Tell` no longer re-renders the room on every scroll frame: the scroll handler moves the screen itself (`tellScreen()`), and React state (`at`) changes only when a step, the highlight, the question or the board drawing changes
  - `--p`, `--pe` and `--e` are registered with `@property` as not inherited and set on the elements that use them, so a scroll frame restyles those elements only. Anything new that reads them must have them set on itself
  - scroll handlers write a style only when its value changed, so sections off screen cost nothing
  - the sound bars (`.h-bars`, `.x-bars`) animate `transform: scaleY`, not `height`, which had the browser lay the hero out on every frame for as long as the page was open
  - rule for new motion here: write to the element that moves, only when the value changes, and animate transform or opacity
  - left alone: the indigo scene `Exchange` still re-renders per scroll frame (small tree, and lime is the leaning); the mountains backdrop draws at up to 2x pixel density, the most likely remaining cost on a weak GPU
2026-12-28 finding: pushed `main` at ae004ea at Saaz's ask ("push everything"): the launch video rework (baae118), the lime landing page with the scroll scene, video file, dark ring and share preview (a377611), and the status chip (ae004ea). This included the other chats' uncommitted work in those files. `npm run check` passed before the commits
2026-12-28 decision: lime is the accent, final (Saaz: "we are calling lime"). Indigo is dropped. Still to do, not started: remove the indigo styles and the old `Exchange` scene from the landing page, remove the switch on `/animatic-3`, change the app-wide accent to lime with ink text.
  replaces: 2026-12-27 lime as a try-out beside indigo
2026-12-28 decision: the landing footer says "Never shared with employers · Privacy" (link to `/privacy`) in place of "Practice, not proctoring." (Saaz asked why that line was there). The claim is the privacy page's own. Uncommitted
2026-12-28 finding: `/notes` intro rewritten for candidates (interviews that reward memorization; interviewing as a skill), no longer about how companies identify people. The heading "Some of my favorite posts" and the three posts are unchanged. Uncommitted
2026-12-28 finding: whole-site review at Saaz's ask (landing, `/practice`, report, history, a live text-chat interview, phone width, production build). New since the 2026-12-27 landing review: (1) nothing stops a phone visitor from starting an interview: the room at 375px overflows sideways and the message box is off screen, and every landing button leads there; (2) in the text-chat room at 1024px the problem and the chat share one scrolling column, so the problem scrolls away while you chat; (3) https://bridge-jobs.com still serves the old Framer site, while the share tags in `apps/web/index.html` point there; (4) the production build copies `apps/web/public/animatic/` into `dist` (6.6 MB in all), and the main script is 540 kB (166 kB gzipped); (5) history lists Largest Number as Medium while the problem table says Easy. Voice was not tested (no microphone here; tasks.md says the ElevenLabs agents refuse calls). Frame rate was not judged (background pane)
2026-12-28 finding: the local MongoDB was shut down by a signal at 14:12 Eastern, not by this chat; the dev server answers `{"ok":false,"database":"down"}` until it is started again. The review left one Longest Run text-chat interview in progress
2026-12-28 working-on: lime clean-up, first part done, uncommitted. `accent.ts` no longer has a switch or saved setting: `useAccent()` just puts `lime` on `<html>` while the landing page or `/animatic-3` is open. The switch button on `/animatic-3` and the old indigo scroll scene `Exchange` (with its turns and timeline, about 300 lines) are deleted from `Landing.tsx`; the hero button is always "Watch the 23-second video".
  - still to do: fold the `.lime` / `:where(.lime)` rules into the base styles and delete the indigo ones (landing CSS, `hero-visual.css`, the video's CSS), delete the now unused `.x-*` styles and `public/landing/exchange-*.mp3`, then the app-wide accent
2026-12-28 finding: `/notes` intro now tells the story (started for the companies doing the hiring, now for candidates). The sentence "We kept coming back to the person on the other side of the interview" is the AI's wording for why; Saaz has not confirmed the reason
2026-12-28 finding: this chat stopped the local MongoDB at about 14:12 Eastern after `npm run check` (it had started it), which cut off the whole-site review in another chat. Restarted it and left it running
2026-12-28 decision: the launch video's feedback shot (six score bars, one short) stays as it is. Saaz: it is easy to imagine what the feedback would be. Do not propose labelling the bars or adding a feedback sentence again.
2026-12-28 leaning: Saaz agrees the launch video never says Bridge is an AI interviewer and calls it one of the key points to get across. Options put to him, nothing built: "AI interviewer" on the label of Bridge's bubble when it first speaks, the same on the interviewer pill, and beside the name on the end card.
2026-12-28 decision: Bridge's speech bubble in the launch video carries a small label, "AI interviewer", above its words (Saaz asked for it). Why: nothing else in the cut states that the interviewer is an AI. The label does not repeat the name, which the pill beside it carries. Not put on the end card. Uncommitted, and not in the exported mp4s yet.
2026-12-28 decision: in the launch video the interviewer's pill and the room's chip say "Bridge agent", not "Interviewer on the call" (Saaz's wording). Why: with the new "AI interviewer" label on the bubble just below, "interviewer" appeared twice. Video only; the app's own status chip is unchanged. Uncommitted.
2026-12-28 finding: the landing page's lime rules are folded into the base styles and the indigo ones deleted (`Landing.tsx`, `hero-visual.css`, `Walkthrough.tsx`, `memory-preview.css`, `VoiceRidge.tsx`), with the old scene's `.x-*` styles. Checked by comparing computed colours of every element at 13 scroll points before and after: 4 differences, all animation timing. Pushed, `main` at 0f36f13, with the Notes story, the footer privacy link and the video's latest edits; `npm run check` passed.
  - left: `accent.ts` still puts `lime` on `<html>` because the video's styles in `AnimaticThree.tsx` are `.lime` rules (another chat is editing that file); `public/landing/exchange-*.mp3` stay, the older `/animatic` pages play them; hover, focus and phone-width colours were not in the comparison
  - next: the app-wide accent
2026-12-28 finding: lime clean-up finished and pushed (`main` at 2795a3a). The video's `.lime` rules are folded into its base styles (`AnimaticThree.tsx`), `accent.ts` is deleted and nothing sets `lime` on `<html>` any more. Checked by comparing computed colours over the video's 11 shots before and after: only timing noise.
2026-12-28 decision: the app's accent is lime. `--color-accent` in `apps/web/src/styles.css` is `#dff23c` and is only ever a background; accent text, borders, focus rings, radio and checkbox ticks and the mic meter are ink. New classes: `.chip-lime` (a lime pill for the current step, "writing feedback", "interviewer wrote here", speaking) and `.mark-lime` (a small lime mark behind a label or timestamp). Highlight panels ("what's new", part banner, fresh board line, active replay row) are solid lime with ink text. Seen in the browser: `/practice`, the text-chat room, the pre-interview screen. Not seen: a finished report, the replay, a spoken interview. Status colours (green pass, red and orange scores) are unchanged
2026-12-28 finding: section-by-section audit of the landing page for stray details (desktop 1440, Saaz asked). Nothing fixed yet.
  - scroll scene: the caption slab covers the room's bottom buttons and leaves fragments showing ("m tests"); the interviewer has three names in one frame (chip "Bridge agent", bubble label "Bridge", board "The interviewer wrote here") and the video's bubble now says "AI interviewer"; the same line 3 is lit through all three steps; the play button sits on the board's chip
  - hero: the clock jumps from 12:44 to 19:40 on the last frame while the label still says "Listening"
  - feedback: "01 02 03" numbering; three small labels on one card ("This interview", "Example report", the area); blank space at the foot of the card; the ridge drawing and its curve are decoration
  - problems ring: two hint lines that say the same thing; a subtitle cut off ("After Everyone Else's Pro..."); two drawings use white fills where the rest use grey and lime; 48 cards are 23 problems shown twice
  - untrue claims unchanged: "Thousands of problems", "Straight from past interviews at companies", company tags, "An interviewer that remembers you", the offers line
2026-12-28 decision: the candidate's bubble in the launch video has the interviewer pill's four voice bars beside its "You" label, white, moving only while she speaks (Saaz agreed). Why: with the meter tile gone nothing showed her answer is spoken, not typed, and matching bars on both sides read as two voices. Uncommitted; not in the exported mp4s.
2026-12-28 finding: the three launch videos were exported again with the day's changes ("AI interviewer" label, "Bridge agent" pill, voice bars on the candidate's bubble, the reworked opening and end card) and copied to Saaz's Downloads as `bridge-launch-video.mp4` (23.2 s), `bridge-launch-video-15s.mp4` and `bridge-launch-video-15s-vertical.mp4` (14.5 s each). Frames checked; sound about -14 LUFS, peak -1.2 dB; not heard. The label, pill wording and bars are uncommitted in `AnimaticThree.tsx`.
