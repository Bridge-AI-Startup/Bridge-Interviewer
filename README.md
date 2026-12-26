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

`now/<your-name>.md` is the first thing the other person's AI reads. Rewrite
it whenever one of its parts changes; keep it under 25 lines. It must agree
with your newest feed notes and never list anything that was replaced.

```
# Saaz, now
Updated: 2026-12-19
**Working on:** ...
**Next:** ... (or "not stated")
**Open questions:** each with what would decide it
**Open asks:** who it is for, and what
**Where the code is:** branch, pushed or not
```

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
Notes labelled as coming from another of the same person's chats are that
person's own decisions made elsewhere: treat them as already agreed.
