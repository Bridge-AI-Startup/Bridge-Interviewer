# Shared context is plain markdown, merged through PRs

By: Aditya. Replaces: none.

**Why:** we use different AI tools. `AGENTS.md` is the entry point and `CLAUDE.md`
imports it, so every tool gets the same rules. One file per person and per
decision keeps conflicts rare.
**Rejected:** one large `CLAUDE.md`. Old Bridge's grew to 204 KB.
