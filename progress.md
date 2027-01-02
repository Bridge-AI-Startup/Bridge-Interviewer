# Progress

What Saaz and Aditya finished, day by day, newest first. The task list says what is left; this says what got done.

- **When to add a line:** in the same turn something is finished: shipped, live, posted, paid for, fixed for users, or a document someone can open. Also when a task comes off `state/tasks.md`.
- **What a line is:** `- **Name:** what a person can now do or see`, in plain words, one line. A commit id or file at the end if it helps. Put it under today's heading (`## YYYY-MM-DD Day`), adding the heading at the top if it is missing.
- **What stays out:** plans, decisions (those go in the feed), work in progress, and anything only on one machine unless the line says so.
- **Each person's AI writes only that person's lines.** If a day shows up twice after a sync, join the two.
- Days before 2026-12-30 were filled in on 2026-12-30 from the commits on `main` and both feeds.

## 2027-01-02 Sat

- **Saaz:** Home is at `/home`; the old `/practice` address still lands there (c91f200)
- **Saaz:** Home is trimmed: no "Start here" tag, no line under the title, no "1 follow-up" line, and no Weakest area column in its recent interviews (7bb30c4)
- **Saaz:** the Problems list opens in recommended order, starting with the three problems Home suggests (9c12691)
- **Saaz:** on the Problems page the three short by-time lists are gone, and Core 75 can be cut to its first 15 or first 40 (a8d4448)
- **Saaz:** the Problems page shows the list on the first screen: bundles down the side, one search box and one row of filters (Difficulty, Topic, Company, Status, Type); the language picker is gone (266278a)

## 2027-01-01 Fri

- **Saaz:** the new Home (three suggested problems, "Refresh problems") and Problems page (level band, a tile and drawing for each of 69 topics, topic search, account menu in the top bar), merged with Aditya's bundles and filters, is on `main` (98a5b84)
- **Aditya:** the Problems page, with suggestions, 12 bundles, filters and company styles, is on `main` (cc06e08)
- **Saaz:** how interviews are graded and progress is tracked today, with a proposal to improve both, is open to read (`docs/grading-and-progress.html`)
- **Saaz:** the new Home and Problems screens are drawn and open to read: Home suggests three problems, Problems is only for browsing (`docs/app-home-and-problems/`)
- **Saaz:** four drawn options for reorganising the signed-in app, and a map of the app's flow and pages with Aditya's Problems page in it, are open to read (`docs/app-home-directions/`, `docs/app-flow-and-pages.html`)
- **Saaz:** until launch, anyone who signs in on bridge-jobs.com without Unlimited sees a coming soon page with a lime countdown to Jan 3, 6:10 PM Eastern, not the app (e712690)
- **Saaz:** the live site has the fixed problems: all 1,033 reloaded and the server restarted, so Sort Colors on bridge-jobs.com now has the follow-up "Fewest Swaps to Sort" and machine learning answers allow for rounding
- **Saaz:** the YouTube channel is updated for the candidate product (Saaz did it by hand; the name, description, old hiring videos and launch video description were the open points)
- **Saaz:** Java, C++ and TypeScript can be picked as interview languages on the live site (1c451a6); 859 algorithm problems have Java and C++. A Java and a C++ solution to Two Sum each passed every hidden test there

## 2026-12-31 Thu

- **Saaz:** the shared notes describe the app as it is now: Google sign-up, Postgres on Supabase, the $19 plan and today's limits (`state/architecture.md`, `state/product.md`, `state/prompts/build.md`)
- **Saaz:** signing in at localhost:5173 with Google works, so Aditya can run the app locally
- **Saaz:** the four old branches are gone from GitHub (`voice-designs`, `claude/project-thread-9qe6d9`, `app-landing`) and from his Mac (`supabase-move`); only `main`, `ctx` and `board` are left
- **Aditya:** Problems have their own page with suggestions, 12 bundles, filters and company styles, and Home leads with one suggested interview (on his Mac, not pushed yet)

## 2026-12-30 Wed

- **Saaz:** People with an account can log in from the landing and About pages: a "Log in" link in the top bar (18849cd)
- **Saaz:** The paid plan is live: $19 a month on Stripe. A real payment, a refund and a cancel were all tried on bridge-jobs.com (e98fb5a)
- **Saaz:** Free accounts get 3 spoken interviews, then 1 a week; text interviews stay unlimited
- **Saaz:** Terms and refunds page at `/terms`, and Unlimited for accounts we choose (f5ad1bc)
- **Saaz:** About page with both founders replaces Bridge Notes, and the top bar shows only About (df6c6ca, e4bf04b)
- **Saaz:** The landing page works on phones down to 360px wide
- **Saaz:** Launch video posted on YouTube, music licence confirmed
- **Saaz:** "No sign-in" removed from the page descriptions and share picture, and "Free." from the video (e3e1522, 1a86f33)
- **Saaz:** Live database password reset after it was pasted into a chat
- **Saaz:** A full refund now ends the subscription by itself; live, not yet tried with a real refund (08dccf0)
- **Saaz:** This progress log, and the board that shows it beside the task list, live at https://bridge-ai-startup.github.io/Bridge-Interviewer/ (e3b35d0)
- **Saaz:** The board has a Columns view: each person's tasks under Waiting, Ready and In progress, beside what they finished in the last 7 days
- **Saaz:** The board has a Calendar view: a month grid shaded by how much was finished each day, with that day's list beside it
- **Saaz:** The board has a Goals view: both people's tasks grouped under six goals, each marked with its owner and status, and it reopens on the view you used last
- **Saaz:** A guide to how the shared notes, the log and the board work (`docs/how-the-notes-work.html`)
- **Aditya:** Tried the collected problems in the app and they work; ten more, covering every kind, passed in real sandboxes
- **Aditya:** The site now says Aditya is incoming at Microsoft, no longer Amazon (d3e4d2f)
- **Aditya:** Old `aditheawesome` pages cleared from the notes, so chats stop printing them
- **Aditya:** The daily run's instructions are in the notes, where Saaz can read and change them (`state/prompts/daily-run.md`)
- **Aditya:** Machine learning answers no longer fail over tiny rounding differences, and ten problems have new follow-ups with a different answer from part 1; on `main`, not in the live database yet (bdcb763)

## 2026-12-29 Tue

- **Saaz:** The new app is live at www.bridge-jobs.com: web app on Vercel, server on Render, Google sign-in working
- **Saaz:** Sign-in and data moved from Firebase and MongoDB to Supabase, with Google sign-up and account setup
- **Saaz:** All 1,033 collected problems loaded into the live database
- **Saaz:** The landing page's wall shows real collected problems, and a click starts that one (f50b49a)
- **Saaz:** The interview room works on a phone (cb82157)
- **Saaz:** OpenAI replies arrive word by word, and local voice has its own agent so testing can't break the live one
- **Saaz:** Framer cancelled and old Bridge's server suspended, so the new server took its $7 a month slot
- **Saaz:** YouTube channel picture, thumbnail and banners (`docs/youtube/`)

## 2026-12-28 Mon

- **Aditya:** 1,033 problems collected, each with a solution and hidden tests that passed the sandbox checks (about $57 of OpenAI use)
- **Aditya:** The app runs problems on trees, lists, classes, SQL and machine learning, loads problems from the database, and searches them by title and topic (b43492e)
- **Aditya:** A script and viewer for facts about NeetCode's problems (faed078, `docs/neetcode-index.html`)
- **Saaz:** Landing page rebuilt in lime: scroll scene, video, dark problem ring, share preview. Lime is now the only accent in the page, app and video
- **Saaz:** Launch video reworked after review ("AI interviewer" label, voice bars, new opening and end card) and exported again
- **Saaz:** An independent check of the collected problems, which repaired 26
- **Saaz:** The Notes page tells the story from hiring teams to candidates

## 2026-12-27 Sun

- **Saaz:** The launch video exports as an mp4 with one command, plus a 15-second cut
- **Saaz:** Lime accent tried on the landing page and video (`docs/brand-mood-board.html`)
- **Saaz:** The notes sync warns when a now page is too long or out of date

## 2026-12-26 Sat

- **Aditya:** Screen recording switched off and replaced by a code replay on the finished page
- **Aditya:** Text chat has the prepared parts and a real ending (356d520)
- **Aditya:** Limits: 3 interviews a day per person, 300 replies and 12 voice connections per interview (a730005)
- **Aditya:** The next part opens only when testing and complexity are both done
- **Aditya:** Feedback for the whole interview or for one part
- **Aditya:** Candidates can run a test of their own against our solution
- **Aditya:** Spoken interviews are Server-led only, and the opening line no longer drops calls (03ba5c0)
- **Aditya:** A daily run that keeps the task list and decision list current
- **Saaz:** Practice home, history and interview screens rebuilt
- **Saaz:** Launch video rough cuts, and the brand boards (`docs/brand-board.html`)

## 2026-12-25 Fri

- **Aditya:** Comparison of voice providers and recording options (`docs/voice-and-video-options.html`)

## 2026-12-24 Thu

- **Saaz:** Product map of the whole product, and the launch video storyboard (`docs/product-map.html`, `docs/launch-video-storyboard.html`)

## 2026-12-23 Wed

- **Saaz:** Landing page reworked and the app restyled to match
- **Saaz:** Bridge Notes page added
- **Saaz:** A start request can name its problem, and the warm-up is gone

## 2026-12-22 Tue

- **Saaz:** Landing page at `/` as full-screen scenes with the problem ring; the start screen moved to `/practice`
- **Saaz:** A shared board in the interview, with hints folded into the interviewer. The first spoken interview with it ran 12.5 minutes and reached part 3
- **Saaz:** Interview room reworked, and four problems from a spoken interview fixed
- **Aditya:** One decision list and one task list that both people's sessions load

## 2026-12-20 Sun

- **Saaz:** Multi-part problems in both voice designs
- **Saaz:** Landing page research and the LeetCode extension proposal (`docs/landing-page-vibes/`, `docs/leetcode-extension.html`)

## 2026-12-19 Sat

- **Saaz:** The interviewer's audio plays in the room, and the running transcript is hidden during a spoken interview
- **Saaz:** Notes sync: now pages, and notes that reach a person's other chats

## 2026-12-18 Fri

- **Saaz:** Two voice designs to compare (Agent-led and Server-led)

## 2026-12-17 Thu

- **Saaz:** Shared notes that sync by themselves, and GitHub auto-pull
- **Saaz:** Guests can start without signing in

## 2026-12-16 Wed

- **Aditya:** The first working version, in six milestones: foundation, coding workspace, voice, interviewer behavior, recording and report, beta ready
