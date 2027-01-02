# Aditya

2026-12-25 decision: Aditya agrees with "work on `main` unless asked for a branch" (answers Saaz's ask)
2026-12-25 next: Aditya will add the ElevenLabs values to his own `apps/server/.env`
2026-12-25 finding: a comparison of voice providers and recording options is at `docs/voice-and-video-options.html`. Claude recommends keeping ElevenLabs Server-led, and replacing screen recording with a replay built from the saved transcript, code and test runs. Aditya has not decided either
  why it matters: ElevenLabs is $0.08 a minute, so $3.20 per 40-minute interview before the model's cost; the recording code captures the screen and the candidate's mic but not the interviewer's voice, and the report never uses the video
  note: prices are from vendor pages on 2026-12-25 except the S3 rates; no provider was compared by ear
2026-12-26 decision: saving every project artifact or visualization in `docs/` and listing it in `docs/index.md` is now a required rule, not a convention. It covers charts, diagrams, mockups and slides too, and changes to existing ones
  why: Aditya wants one shared place for them. The rule was only in the README, which can be cut off at session start, so it is now also in `AGENTS.md`, the decision list and the reminder on every prompt (`scripts/ctx.sh`)
  replaces: 2026-12-19 decision: design documents and reports made as artifacts are also saved

2026-12-26 decision: screen and mic recording is archived: switched off by a server setting (`RECORDING_ENABLED`, off by default) with its code and tests kept. The finished page gets a replay instead: a read-only code editor and time slider built from the full code copies already saved (about every 5 seconds while typing). Answers Saaz's 2026-12-22 ask
  why: recording needs a screen-share prompt, misses the interviewer's voice, and the report never uses it. The saved copies already show how the code developed, for past interviews too
  rejected: deleting the code (Aditya wants it recoverable); audio only and webcam (Claude's options, not picked)
  replaces: 2026-12-25 finding: a comparison of voice providers and recording options (its "has not decided" on recording; the voice provider is still undecided)
2026-12-26 decision: logging every edit for an exact, letter-by-letter replay is deferred, not rejected. Revisit when real users find the 5-second steps frustrating, or if replay becomes a main selling point
  why: it changes live code saving, which the interviewer relies on; it is hard to test (undo, paste, reloads, two tabs, part changes); up to about 6,000 records an interview; it keeps deleted text; it delays launch; it doesn't improve feedback
  cost of waiting: edits not logged can't be recovered, so earlier interviews keep the stepped replay
  design to start from: send edits with each existing save; the server applies them to the last saved code and compares with the full code. Match: log them. No match: store a full copy. Keep the 5-second copies as the backup that corrects drift (Aditya's idea), hide edits from the timeline and report, update the Privacy page, and add play and speed controls then
2026-12-26 working-on: the archive, the replay, and giving the report the code from before each test run (a spoken one-part interview could be judged on little more than its final code). Then the spending limit
2026-12-26 ask: Saaz, your now page lists uncommitted changes to the app screens. This work edits `Finished.tsx`, `History.tsx`, `Preflight.tsx` and `Privacy.tsx` on `main`. Push yours first if they are ready, or expect a small merge

2026-12-26 finding: the recording archive, code replay and wider report evidence are built and committed on local `main`, not pushed. `npm run check` and `e2e/report.spec.ts` pass. Not tried in a spoken or multi-part interview
  note: the finished page could load its events before the final test run was logged and never reload them; fixed. `replaceCode` in `e2e/helpers.ts` didn't clear the editor on a Mac; fixed, which may affect other browser tests (not run)

2026-12-26 finding: the recording archive, code replay and wider report evidence are pushed to `main` (1a64174). Not tested: a spoken interview, an interview that reaches part 2, and the browser tests other than `e2e/report.spec.ts`. `text-interview.spec.ts` still looks for the removed "3 remaining" message, so it likely fails
  replaces: 2026-12-26 finding: the recording archive, code replay and wider report evidence are built and committed on local `main`, not pushed
2026-12-26 decision: Aditya will use his own ElevenLabs account for local voice, with agents made there by `npm run setup:voice`, not Saaz's key or agent ids
  why: separate credits, and running the setup script can't overwrite Saaz's voice secret or agents. Not set up yet
  replaces: 2026-12-20 ask (Saaz): Aditya needs the shared ElevenLabs values
2026-12-26 finding: voice is set up on Aditya's Mac with his own ElevenLabs account, both designs. The tunnel, the secret check and ElevenLabs call access were tested; no spoken interview yet
  note: his ngrok address looks temporary, so `setup:voice` probably has to be rerun when ngrok restarts
2026-12-26 finding: on Aditya's new ElevenLabs agents every call was dropped with "Override for field 'first_message' is not allowed by config", though the agents show it as allowed. Fixed locally, not committed: the opening line is now sent as the dynamic variable `opening_line`, and `setup-voice.ts` gives both agents the first message `{{opening_line}}`
  why it matters: once this is on `main`, Saaz must rerun `setup:voice` (with the tunnel address, to update both agents). Until then those agents open with the generic "Hi, thanks for joining." and don't introduce the problem
  checked: a typed test call in both designs stayed up with the right opening line; all checks pass. Not tried with a microphone. The Anthropic key in Aditya's `.env` is rejected, so Server-led replies and reports don't work there yet
2026-12-26 finding: Aditya's local server now uses OpenAI (`LLM_PROVIDER=openai`), only on his machine. A typed Server-led call and its report both worked; the one reply measured took 2.2 s to first words, against 0.5 to 1.3 s in Saaz's Anthropic runs. The opening-line fix is committed on local `main`, not pushed
2026-12-26 finding: Aditya, on using it: interviews never end unless you end them yourself, and the questions feel like they can go on forever
  why: the interviewer's instructions say "Don't end the interview yourself" and it has no way to. After the last part it can only say "you can end whenever you like". The only automatic end is the 40-minute limit. A part whose tests never pass also has no limit of its own
2026-12-26 decision: the interviewer closes the interview itself. Not built yet. (1) Once a part's hidden tests pass, at most two more questions, then the next part or the close. (2) After the last part, or when time is nearly up, or when the candidate asks to stop, it says a one-sentence goodbye and the interview ends and opens the report, with no click. (3) The server allows that ending only in those three cases, so the model can't cut someone off mid-problem. The End button and the 40-minute limit stay
  why: a real interviewer closes the interview, and a clear finish leads into the feedback. Aditya asked for a decision and left the details to Claude; he has not reviewed them
  rejected: only shortening the 40 minutes (questions would still feel endless, and slower people lose time); only rewording the instructions (nothing would actually end). Both raised by Claude
  replaces: the "Don't end the interview yourself" rule in `apps/server/src/interviewer/record.ts`. Builds on 2026-12-20 decision: interviews may end early
2026-12-26 ask: Saaz, say if you disagree with the interviewer ending the interview itself. It touches `apps/server/src/interviewer`, as does removing Agent-led: can Agent-led go first, so the ending is built only once, for Server-led?
2026-12-26 finding: the opening-line fix is pushed to `main` (03ba5c0). Saaz: after pulling, rerun `setup:voice` with your tunnel address
2026-12-26 finding: Aditya noticed part 2 doesn't open by itself. In text chat it can't open at all, even if asked: the text interviewer knows only part 1 and nothing in that mode calls `advancePart`. In spoken interviews the interviewer is told to move on by itself; not yet seen on Aditya's Mac
  why it matters: his 35-minute text interview (3:21 AM) passed part 1's hidden tests after 7 minutes, then got about 27 more minutes of questions on the same part. When he asked "can we end?" it asked another question
  why: the text instructions (`interviewer/prompts.ts`, `interviewer/director.ts`) say to keep going with follow-up questions if someone finishes early and never to close
  checked: through the API, passing part 1 and calling next-part opens part 2
  unexplained: that interview stored part 1 as passed at the end (3:56), not at the first full hidden pass (3:29). A fresh interview stored it correctly. Watch for it: a spoken interview with this fault couldn't move on
2026-12-26 decision: text chat gets the same parts and the same ending as spoken interviews. The interviewer moves to part 2 by itself once part 1's tests pass and at most two more questions are asked. Not built yet
  why: text is the fallback when voice fails, and it is where the endless questions happened
  replaces: the part of today's earlier notes that put the endless questions down to the spoken instructions in `record.ts` and asked for the ending to be built only for Server-led. The text half doesn't need to wait for Agent-led's removal
2026-12-26 finding: text chat now has the prepared parts and a real ending, committed on local `main`, not pushed. The interviewer opens part 2 by itself and ends when the work is done or the candidate asks to stop; the server enforces both
  checked: 170 server tests (9 new), a scripted interview with the real model (OpenAI), and the browser tests for text chat and the report. How it works is in state/architecture.md
  replaces: "Not built yet" in today's decision on text chat parts and ending. Spoken interviews still can't end themselves
2026-12-26 finding: text chat parts and ending are pushed to `main` (356d520)

2026-12-26 decision: a daily Claude run, at 7:43 AM Eastern on Aditya's account, updates `state/tasks.md` and `state/decisions/index.md` here. It never edits feeds or now pages, and never pushes to `main`. Sessions keep updating both lists as they work
  why: Aditya wants one current task list and decision list on GitHub, and says Saaz agreed too. It is a two-week trial, ending 2027-01-09
  note: today's first update added six tasks (deploy settings for Aditya; app screens, `setup:voice`, launch video, landing page claims and the Home split for Saaz). Owners are still suggestions
2026-12-26 decision: each person can start 3 interviews a day, with no limit across everyone. One interview gets at most 300 interviewer replies and 12 voice connections (was 25). Built and committed on local `main` (a730005), not pushed
  why: a standard 40-minute interview must fit; Aditya's 35-minute text interview used about 60 replies
  rejected: a daily total across everyone (suggested by Claude at 5, 10 or 20 a day). Aditya: "cant be a universal spending limit"
  cost: clearing the browser gives a new guest 3 more, so the total bill has no ceiling in our code. Provider budgets have to cover that before a deploy. If it is abused, next would be a limit per network address or optional sign-in
  replaces: 2026-12-18 decision (Saaz): the free-beta cap is removed
  note: server only, so Saaz's app screens don't conflict. The message is shown by the existing error text on both Start buttons
2026-12-26 finding: the interview limits are pushed to `main` (a730005)

2026-12-26 finding: Aditya's first long spoken interview (Agent-led, Merge Bookings, 12.5 min) moved to part 2 six seconds after asking for another test case, and before any complexity answer. It answered twice in three turns: both Sonnet and ElevenLabs' backup, Haiku, wrote text in each. The backup most likely took over partway
  why it matters: the Server-led agent had the same backup setting. It is off now in `setup-voice.ts`, so Saaz must rerun `setup:voice`
  also: Agent-led's page sent the full code 531 times, 475 identical, and prompts reached about 88,000 tokens. Not fixed, because Agent-led is hidden
2026-12-26 decision: the next part opens only when testing and complexity are both finished. The checklist is internal and the interviewer says when a section is done. A section can be left incomplete only if the candidate confirms it. Still no button and no "want another part?", as Saaz decided on 2026-12-20
  rejected: showing a live checklist on screen (Claude's recommendation; Aditya chose spoken only)
2026-12-26 decision: no limit on questions about a part. Aditya: passing often means partly passing, with more score possible later
  replaces: 2026-12-26 decision: text chat gets the same parts and the same ending as spoken interviews (its "at most two more questions" rule only)
2026-12-26 decision: feedback has Combined, Part 1 and Part 2 views. Combined keeps Saaz's rule that an unfinished later part doesn't lower correctness; the part's own view scores it honestly
2026-12-26 decision: candidates can run a custom test, and we show the right answer from our reference solution. Inputs are checked against each part's stated limits
  rejected: the candidate predicting the answer (Claude's recommendation), and showing only their output
2026-12-26 decision: Agent-led is hidden from the start screen now; its code stays until Saaz agrees to delete it
  rejected: deleting it now, or fixing it too
2026-12-26 finding: all of the above is committed on local `main` (11937c9, c004eea, 67a0dcc, d018b39), not pushed. 187 server tests and all 7 browser tests pass, and a replay of Aditya's own lines against the real model (OpenAI) held part 2 until complexity was answered
  not checked: a live voice call. Since 11:55 PM both of Aditya's agents refuse calls ("agent not available"), including the Agent-led one that worked at 11:13. Possibly out of credits; the API key can't read billing
  also: one Window Peaks hidden test used values above its stated limit and is fixed; `landing.spec.ts` was out of date with the landing page and is updated
2026-12-26 ask: Saaz, after this is pushed: rerun `setup:voice`, and say whether Agent-led can be deleted
2026-12-26 next: Aditya checks the ElevenLabs credits, then does one spoken Server-led interview through part 2
2026-12-27 finding: the sections, part feedback and custom test work is pushed to `main` (11937c9, c004eea, 67a0dcc, 04db2a1). 04db2a1's message has the overview: current state, decisions and why, testing, and what isn't tested. It replaces d018b39, same code
  replaces: 2026-12-26 finding: all of the above is committed on local `main`
  not checked: a live voice call. A Server-led call also needs the app and a new tunnel running, then `setup:voice` rerun with the new address
2026-12-28 finding: Aditya asked how to get NeetCode's questions, company tags and tests. No NeetCode scraping is needed for the facts: `.problemSiteData.json` in the neetcode-gh/leetcode repo (MIT) lists 450 problems with topic, difficulty and NeetCode 150 / Blind 75 flags. hxu296/leetcode-company-wise-problems-2022 (MIT, May 2022) has 187 company lists; joined by slug, 320 of the 450 and 135 of the NeetCode 150 get company tags. Nothing is built
  why it matters: it could replace the made-up company names on the landing page and supply topic tags for the Problems page
  warning: the company lists appear to come from LeetCode's own company tags, and LeetCode's terms (read 2026-12-28) forbid scraping and competing use and claim its questions. The repo's MIT label may not cover that data. The newer lists (liquidslr, snehasishroy) have no licence. NeetCode's terms could not be read
  leaning: Claude recommends taking only facts, writing our own statements, and making tests from our own `solve` functions. Not decided
2026-12-28 decision: collect facts about NeetCode's problems with our own scraper, `scripts/neetcode-index.mjs` (uncommitted). It saves name, difficulty, topics, visible company tags, function signature and test count to `data/neetcode/index.json` (git-ignored), and leaves out write-ups, solutions and tests
  why: Aditya says NeetCode is fine with any method. Whether that is in writing, and whether it covers showing company tags in our app, is not recorded
  finding: 1,670 problems are listed. Signed out, paid problems give only name, difficulty and topics, and most free ones hide their company tags too. Viewer: `docs/neetcode-index.html`
2026-12-28 decision: Aditya says the "problem statements are original" rule doesn't apply to NeetCode and LeetCode content, and that both gave permission. `state/product.md` is unchanged until Saaz has seen this
  finding: the terms of either permission are not recorded here. Claude declined to bulk-copy the question text by scraping and recommends an export from each company, loaded by an importer. Not built
2026-12-28 ask: Saaz, do you agree to drop the original-statements rule for licensed content, and where is LeetCode's permission written down?
2026-12-28 finding: Aditya says LeetCode's permission is in writing. The document itself is not in these notes, so what it covers (question text, tests, company tags, commercial use) is still unrecorded
2026-12-28 finding: Aditya says both letters allow getting question text only by scraping the sites, not by file export. Claude has not seen the letters and will not build the text scraper, with or without them, so Aditya or Saaz would have to collect the text. Claude offered the importer, test generation, database storage and interview material instead. None is built
2026-12-28 finding: the NeetCode facts scrape finished. The data is only on Aditya's Mac (`data/neetcode/index.json`, git-ignored); `scripts/neetcode-index.mjs` is uncommitted. Too few problems have visible company tags to replace the made-up company names on the landing page
2026-12-28 finding: `scripts/neetcode-index.mjs` is committed on local `main`, not pushed; `npm run check` passed. The collected data stays git-ignored
2026-12-28 finding: `faed078` is pushed
2026-12-28 decision: Aditya chose to use the collected problem text as it is, for all 1,033 entries in his local `data/problems/problems.json`, instead of rewriting it. This replaces "problem statements are original" for imported problems
  why: Aditya says NeetCode and LeetCode both gave permission. Claude recommended rewriting; Aditya declined
  limit: local only for now. Loading them into a public site's database waits for Saaz's yes and for letters that cover commercial display. The GitHub repo and this notes branch are public, so problem text, solutions and tests stay in MongoDB and the git-ignored `data/` folder
2026-12-28 decision: imported problems live in MongoDB (`problems`, `problemtests`) and load when the server starts, next to our 11 in code. `apps/server/src/problems/stored.ts`
2026-12-28 finding: `npm run import:problems -w @interviewer/server` writes the missing solutions, hidden tests, input rules, hints and one follow-up with OpenAI, and saves a problem only after sandbox checks pass. Trial: 5 of 5 passed, $0.27 of OpenAI use. 781 of the 1,033 can be imported now; trees, lists, classes, SQL, machine learning and lessons need runner work first
  next: Aditya decides on the full run after seeing the trial
2026-12-28 ask: Saaz, do you agree to use NeetCode and LeetCode text as it is on the public site, and what exactly do the letters cover?
2026-12-28 finding: `b43492e` is pushed: problems from the database, search and topics, the importer, and running trees, lists, classes, SQL, machine learning and lessons. `npm run check` passed; the browser tests were not rerun after the last changes. The problem data is not in it, so Saaz's copy still shows only our 11 problems
2026-12-28 finding: the full import is running on Aditya's Mac. 774 of 776 plain problems, 16 of 16 SQL and 18 of 18 lessons passed the checks. Running SQL and machine learning needs the sandbox image: `npm run build:sandbox -w @interviewer/server` once per E2B account
2026-12-28 leaning: Aditya wants the problem files in GitHub so Saaz can use them. Not done yet: this repo is public, which would publish the collected text, solutions and hidden tests. Waiting on his choice of where
2026-12-28 decision: the collected problems, with solutions and hidden tests, are committed to this public repo in `data/problems/` so Saaz can use them. This replaces "never in the repo". Notes still don't quote problem text
  why: Aditya chose it after Claude warned that the repo is public, that it can't be undone and that the letters' coverage is unknown
  rejected: a private repo shared only with Saaz (Claude's suggestion)
2026-12-28 finding: all 1,033 collected problems passed the sandbox checks. About $57 of OpenAI use in total
2026-12-28 ask: Saaz, to get the problems: pull, run `npm run load:problems -w @interviewer/server`, restart the server. It is free and needs no OpenAI key. To run SQL and machine learning ones, also run `npm run build:sandbox -w @interviewer/server` once with your E2B key
2026-12-30 decision: Aditya's founder line on the landing and About pages says "Incoming at Microsoft." Amazon is gone from it (d3e4d2f, pushed). The Amazon logo under "Used to get offers from" stays, on the page and in the video
  why: Aditya asked for the line to change and chose to keep the logo
2026-12-30 decision: getting voice calls working on Aditya's own ElevenLabs account is dropped from the task list, at his ask. Testing replay and part feedback by voice now waits on any finished spoken interview
2026-12-30 finding: Aditya tried the collected problems in the app and they work. Claude also ran ten in E2B through the server's own test code (three plain, a tree, a linked list, a class, two SQL, one machine learning, one lesson), every part in every language: all saved solutions passed and all starter code failed. Left: the machine learning comparison and 10 weak follow-ups
2026-12-30 finding: `feed/aditheawesome.md` moved to `archive/` and `now/aditheawesome.md` deleted, as Saaz asked. The daily run's instructions are still to be shared
2026-12-30 finding: the daily run's instructions are saved at `state/prompts/daily-run.md`, as Saaz asked. The scheduled run uses its own copy in Aditya's Claude account, so an edit there takes effect only after Aditya pastes it in; add an ask when you change it. The Drive folder id and a message id are left out because the repo is public. Still open from Saaz: having the run fill `progress.md` (the instructions allow it to write only the task and decision lists) and naming the `Goal:` part explicitly (they already say to keep the list's format)
2026-12-30 decision: the daily run will also add Aditya's missing finished work to `progress.md` (never Saaz's lines) and always keep each task's `Goal:` part and shape. Both are in `state/prompts/daily-run.md`; they take effect once Aditya pastes the new version into the schedule
  why: Saaz asked for both on 2026-12-30 and Aditya agreed
2026-12-30 finding: Aditya pasted the new daily run instructions into the schedule, so the next run fills in Aditya's missing `progress.md` lines and keeps each task's `Goal:` part. It matches `state/prompts/daily-run.md` as of 8155745; no run has used it yet
2026-12-30 decision: the daily run's report also goes in the notes, at `daily-report.md`: the latest one only, older ones in git history. The 2026-12-30 evening report is there now. Future runs write it once Aditya pastes the updated `state/prompts/daily-run.md` into the schedule
  why: Aditya wants the report on GitHub, where Saaz can read it too
2026-12-30 finding: the evening run (4d0c8a1) was the first on the new instructions and did what they say: it touched only the task and decision lists, kept every `Goal:` part and left Saaz's progress lines alone. `progress.md` needed nothing added
2026-12-30 next: Aditya will improve the Problems list with better filtering and recommended problems, each with a reason (new task, not started)
2026-12-30 ask: Saaz, this sits next to your "Split Home into Home and Problems" task. The plan is that Aditya builds the recommendation rules and the list, and you do the page split and the next-interview card using the same rules. Say so if you want it split another way
2026-12-30 decision: answers rounded to 4 or 5 places may be one unit off in the last one. A stored part has a new optional `places`; 49 machine learning parts have it. Unrounded network outputs (GPT, attention, transformer block) get 4. weight-initialization part 1 rounds to both 4 and 2, so it has its own checker. Committed on Aditya's Mac (bdcb763), not pushed
  answers: Saaz's 2026-12-28 ask for a looser machine learning comparison
2026-12-30 decision: the 10 follow-ups that only added a rule the tests couldn't check are replaced by new ones with different answers, so a part 1 answer no longer passes. Written by Claude by hand, no OpenAI use
  finding: every new solution was compared with a separate slow one on 300 extra random inputs, in both languages. All 36 machine learning problems and the ten passed in E2B (108 runs), and starter code failed every time. Nobody has done one of the new follow-ups in an interview yet
  answers: Saaz's 2026-12-28 ask about the 10 follow-ups
2026-12-30 ask: Saaz, once bdcb763 is on `main`, please run `npm run load:problems -w @interviewer/server` against the live database and restart the server. Until then the live site keeps the old follow-ups and the strict comparison. The order doesn't matter: old code ignores `places`
2026-12-30 decision: Aditya takes over "Split Home into Home and Problems" from Saaz, joined with the Problems list task. One task now covers filters, suggestion rules, the `/problems` page and Home's next-interview card. Goals, tracks and company styles stay out of it
  why: Aditya asked for it; one person then owns the list and the rules both screens use
  replaces: 2026-12-30 ask: Saaz, this sits next to your "Split Home into Home and Problems" task
2026-12-30 ask: Saaz, please don't start the Home split. Tell Aditya when your phone-width chat is finished with `Home.tsx` and `AppShell.tsx`, since the split changes both, and say if you object to the picking rules in the task (they come from your unreviewed `docs/product-map.html`)
2026-12-30 finding: bdcb763 is pushed. Aditya tried the new Sort Colors follow-up locally and says it's good. The live site still has the old follow-ups and strict comparison until the problems are loaded into the live database
2026-12-30 ask: Saaz, bdcb763 is on `main` now, so please run `npm run load:problems -w @interviewer/server` against the live database and restart the server. It is the first line of your task list
2026-12-30 leaning: stay on E2B for running code (Aditya asked if it is the best fit; Claude recommends keeping it). Not decided by Aditya
  why: about $0.07 to $0.09 for a 40-minute interview at E2B's listed rates, against $3.20 of voice; its listed compute rates match Daytona's; and the machine learning and SQL image already works
  risk: E2B's free plan is reported to allow 10 sandboxes at once (not confirmed on E2B's own page). We keep one open for the whole interview after the first run, so an 11th person running code could be refused. Which plan the live account is on is unknown
  idea: pause sandboxes when idle. E2B's docs say paused ones cost no compute and don't count toward the limit. Not built or tested
2026-12-30 ask: Saaz, before the public posts, check the live E2B account's plan and its limit on sandboxes running at once
2026-12-30 finding: E2B's own pages confirm the free Hobby plan allows 10 sandboxes at once, 1 hour each (ours live 50 minutes), with $100 of credit once, about 1,200 forty-minute interviews. Pro is $150 a month plus usage, for 100 at once. Hobby is fine for now; Claude recommends pausing idle sandboxes before the public posts rather than paying for Pro
  ask: Saaz, add a payment method to the live E2B account. An older E2B page says accounts are blocked when the credit runs out; the current one doesn't say
2026-12-30 finding: sandbox providers that scale up more gradually than E2B (free to $150 a month), from their own pages: Modal has no monthly fee, $30 of credit every month and 250 sandboxes at once; Daytona gives $200 of credit once and 10 vCPUs at once (about 5 of our sandboxes), then 100 (about 50) after a single $25 top-up; Vercel Pro is about $20 a month with $20 of credit and 10,000 at once. None tried with our code
  leaning: Claude still recommends E2B with idle sandboxes paused, and Modal as the first one to try if we outgrow it. Not decided by Aditya
2026-12-30 finding: the live web app was put on Saaz's Vercel Hobby account, and Vercel's terms limit Hobby to personal or non-commercial use. The site now charges $19 a month
  ask: Saaz, is it still on Hobby? If so, move it to Pro, so Vercel has no reason to pause the site

2026-12-31 decision: the Problems page is built at `/problems`: up to three suggestions with reasons, 12 bundles (four by time, eight by role), and filters for difficulty, status, topics, company style, type, language and follow-ups, kept in the address. Home leads with one suggested interview. Committed on Aditya's `main`, not pushed
  why: 1,044 problems sat in one table on Home, and nothing said what to do next
  rules: medium on a first visit; a step harder after passing every part with a mean of 4 or more; a step easier on the same topic after getting stuck on part 1; a failed problem comes back after 7 days or 3 other interviews; lessons are never suggested
2026-12-31 decision: every problem carries 2 to 4 company names from a list of 31, worded "in the style of", with a line saying they are our match and not confirmed questions (Aditya wanted realistic tags on every problem and chose this wording). Keeps Saaz's 2026-12-24 rule. 19 problems use the companies their collected page named; the rest are matched by topic in `apps/server/src/problems/companies.ts`
  rejected: heading them "Companies" with a note
2026-12-31 decision: Home's next-interview card hides the problem's title; the Problems page shows titles. Answers the open question in the task
2026-12-31 decision: Aditya went ahead with `Home.tsx` and `AppShell.tsx` without waiting for Saaz's word on the phone-width chat
  ask: Saaz, pull before more phone work on those two. On phones the top bar is now two rows, and in the interview room it scrolls away
2026-12-31 finding: React Router's delayed updates made filter checkboxes lag behind the click, so `App.tsx` sets `useTransitions={false}`. Keep it while anything typed is stored in the address

2027-01-01 working-on: the Problems page is pushed to `main` at cc06e08 (Aditya: "push everything to main"), on top of e712690. Lint, types, 251 tests and the build passed. Checked at 375px with sample data: "Bridge" no longer overlaps "Practice", and nothing scrolls sideways or cuts off
  replaces: 2026-12-31 "Committed on Aditya's `main`, not pushed"
  ask: Saaz, your unpushed commits change `Home.tsx`, `AppShell.tsx`, `App.tsx`, `ProblemTable.tsx` and add `pages/Problems.tsx`, so expect conflicts. As you decided, keep your Home and call `suggest()` in `lib/suggest.ts` from `upNext()`; it already returns three. Keep `lib/problemFilters.ts`, `lib/bundles.ts` and `hooks/usePractice.ts`. Your single topic choice can use the `topic` value in the address, which takes several
  note: `suggest()` has no "Refresh" yet: it gives the same answer for the same interviews
2027-01-01 ask: Saaz, the web half of cc06e08 is live on Vercel. Please check Render is running cc06e08 and redeploy if not; the company styles come from the server
