# Shared context

What both founders, and any AI tool, need to know to work on this project.
It works the same in Claude Code, Codex and Cursor. Keep it short: every line
here costs attention in every session.

## What is here

| File | Holds | Line limit |
|---|---|---|
| [product.md](product.md) | Who it is for, scope, limits | 100 |
| [architecture.md](architecture.md) | How the system works today | 200 |
| [bridge-reuse.md](bridge-reuse.md) | What was copied from old Bridge | 120 |
| `decisions/` | One file per decision, never edited later | 40 each |
| `status/` | One file per person, edited only by them | 40 each |
| `plans/` | What we intend to build | 150 each |
| `prompts/` | Reusable prompts, such as [build.md](prompts/build.md) | 250 each |

When sources disagree, trust them in this order: code, newest decision,
`architecture.md`, plans.

## Load: at the start of a session

1. Read `product.md` and every file in `status/`.
2. Read only the plan for the task at hand.
3. Open `architecture.md`, `bridge-reuse.md` or a decision when the task needs it.

## Save: at the end of a session

In Claude Code, run `/context-save`. In other tools, say "follow the save steps
in context/README.md".

1. Rewrite your own status file. Replace old text, do not add to it.
2. If you made a choice the other person could reasonably question, add a
   decision file using the format below.
3. If the code changed how the system works, update `architecture.md` in the
   same PR. If you copied code from old Bridge, add it to `bridge-reuse.md`.
4. Run `npm run check:context`.

Never save secrets, personal data, chat logs, or anything the code makes obvious.
If a file is over its limit, shorten it. Raise a limit only if you both agree.

### Decision format

Name the file `YYYY-MM-DD-short-name.md`.

```markdown
# The decision, in one sentence

By: name. Replaces: none, or a link to the older decision.

**Why:** the reason.
**Rejected:** other options, and why not.
```

## Merge: before opening a PR, and when there is a conflict

In Claude Code, run `/context-merge`.

1. Commit your work, then fetch and merge `origin/main` into your branch.
2. Resolve conflicts with this table.
3. Read the other person's new decisions. If one contradicts your work, stop
   and tell both people.
4. Run `npm run check:context`.

| File | Rule |
|---|---|
| `status/*` | Keep the version from the file's owner |
| `decisions/*` | Keep both files. To change an old decision, add a new one that replaces it |
| `architecture.md`, `bridge-reuse.md` | Make it match the merged code. Never keep both versions |
| `product.md`, `plans/*` | Combine edits that agree. If they disagree on meaning, ask both people and record the answer as a decision |

## Weekly cleanup

One person, one PR: remove finished plan items, shorten files near their limit,
and fix anything that no longer matches the code.
