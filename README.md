# Shared notes

This branch (`ctx`) is how Saaz and Aditya's AI sessions share decisions,
thinking and asks without a code push. `scripts/ctx.sh` on the code branches
syncs it into `.ctx/` and is run by hooks. Edit this file to tune the rules.

## Layout

- `feed/<name>.md`: one per person, append-only. Only that person's AI writes it.
- `state/`: how things are now (product, architecture, decisions, plans).
- `archive/`: old feed notes moved out by the reconciler.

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
other person's file. Kinds: decision, rejected, leaning, working-on, finding,
ask. Say who raised a rejected idea (the person or an AI).

```
2026-12-17 decision: one sentence
  why: the reason
  rejected: the option that lost (why)
```

## When you receive notes

If a note from the other person affects the current work, tell the user and
adjust. If it contradicts what the user is doing, stop and say so. An `ask`
addressed to the user should be raised with them once.
