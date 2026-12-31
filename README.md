# Shared notes

This branch (`ctx`) is the only shared context for the project. It is how
Saaz and Aditya's AI sessions share decisions, thinking and asks without a
code push. `scripts/ctx.sh` on the code branches syncs it into `.ctx/` and is
run by hooks. It replaced the `context/` folder on 2026-12-17. Edit this file
to tune the rules.

## At the start of a session

Read `state/product.md`. Open `state/architecture.md`, `state/bridge-reuse.md`,
a plan in `state/plans/` or a decision in `state/decisions/` when the task
needs it. To build a milestone, follow `state/prompts/build.md`.
When sources disagree, trust: code, newest feed note, `state/`.

## Layout

- `now/<name>.md`: one per person, short, rewritten in place. Where they are now.
- `feed/<name>.md`: one per person, append-only log. Only that person's AI writes it.
- `state/`: how things are now (product, architecture, decisions, plans).
- `progress.md`: what each person finished, day by day. Rules are at its top.
- `daily-report.md`: the latest daily run's report, replaced by each run.
- `docs/`: design documents and reports, one file each, with `docs/index.md` listing them.
- `archive/`: old feed notes moved out by the reconciler.

There are no status files. What you are working on goes in your feed as a
`working-on` note. New decisions go in your feed, not in `state/decisions/`.

Until the reconciler exists, keep `state/` true yourself: when your code
changes how the system works, update `state/architecture.md` in the same
session; when you copy code from old Bridge, add it to `state/bridge-reuse.md`.

## When to write a note

Test: would the other person, or their AI, do something differently if they
knew this? If yes, append to your own feed file before the turn ends. If it
only matters to this session, write nothing. Most turns write nothing.

Write: decisions, rejected options and opinions (with why), leanings not yet
decided, changes of direction, what you are starting or stopping, findings
the other person must act on, and asks for them.
Skip: explanations, questions, routine commands, local setup, fixes that are
obvious from the code.

## Format

Append to the end of `feed/<your-name>.md`. Never edit older notes or the
other person's file. Kinds: decision, rejected, leaning, working-on, next,
finding, ask. Say who raised a rejected idea (the person or an AI).

Keep one current `next` note: when the user says or agrees what they will do
next, or it changes, append a new one. The newest `next` is the plan.

```
2026-12-17 decision: one sentence
  why: the reason
  rejected: the option that lost (why)
```

## The now page

`now/<your-name>.md` is the first thing the other person's AI reads. It must
agree with your newest feed notes and never list anything that was replaced.

One person often runs several chats at once, and each chat knows only its own
work. So the page has one section per thread of work, and a chat rewrites only
its own:

```
# Saaz, now
Updated: 2026-12-26

## Launch video
**Working on:** ...
**Next:** ... (or "not stated")
**Open questions:** each with what would decide it

## App screens
...

## Asks
- Aditya: what you need from him
**Where the code is:** branch, pushed or not
```

- Find the section for this chat's work, or add one. Rewrite the whole
  section whenever one of its parts changes; leave the other sections alone.
- Set `Updated:` to today every time you touch the page.
- `## Asks` and the code line belong to every chat. Add to them, and correct
  them when you know they are wrong.
- When a section's work is finished or dropped, delete the section.
- Keep the page under 40 lines and 3,500 characters. `scripts/ctx.sh` warns
  when it is longer, and when its date is older than your newest feed note.
  Act on the warning in the same turn.

## The progress log and the board

`progress.md` is the record of what got done; `state/tasks.md` is what is left.
In the same turn something is finished (shipped, live, posted, fixed for users,
a document someone can open, or a task coming off the task list), add one plain
line under today's date, for your own person only. Don't wait to be asked, and
don't log plans or work in progress. `scripts/ctx.sh` says at session start
when a day with your commits has no line of yours.

`docs/board/index.html` shows both files as one page (done and left, by person
and by day). It holds no data and reads the two files from this branch on
GitHub each time it opens, so it never needs publishing. Keep the formats it
reads: `## YYYY-MM-DD Day` and `- **Name:** text` in `progress.md`; `## Name`
and `- **Title.** Goal: <goal>. Status. ... Done when ...` in `state/tasks.md`
(the goal groups tasks in the board's Goals view; the status picks the column). To see it
with this machine's unsynced notes, start the `board` entry in
`.claude/launch.json` and open `http://localhost:4321/docs/board/index.html`.

## Design documents

Required, without being asked: whenever you make or change an artifact or
visualization for this project (page, report, diagram, chart, mockup, slides),
save its source in `docs/` before the turn ends and add or update its
line in `docs/index.md`: file, one-sentence summary, date, author, and the
artifact link if there is one. Then add a `finding` note pointing to it. The
other person's AI reads the file here; the artifact link itself is private to
its owner unless they share it.

## Replacing an older note

When a note changes or cancels an earlier one, add a line
`  replaces: <date> <kind>: <its first few words>` so a reader knows the old
one no longer holds. Do not edit the old note.

## When you receive notes

If a note from the other person affects the current work, tell the user and
adjust. If it contradicts what the user is doing, stop and say so. An `ask`
addressed to the user should be raised with them once.
When a note from the other person answers an open ask on your person's now
page, delete that ask at once, whatever your chat is about. The answer is in
their feed; the ask is on your page, and no other chat will remove it.
Notes labelled as coming from another of the same person's chats are that
person's own decisions made elsewhere: treat them as already agreed.
