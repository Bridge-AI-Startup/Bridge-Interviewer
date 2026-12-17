# Saaz

Updated: 2026-12-17

**Done:** ran the app locally (text mode, local code runner). Built a
prototype for sharing context automatically: branch `ctx` holds notes,
`scripts/ctx.sh` and hooks sync it into `.ctx/` (see `.ctx/README.md`).
`scripts/sync-main.sh` keeps local `main` current. Live notes are now in
`.ctx/feed/saaz.md`, not here.
**In progress:** play-testing full interviews as a new user.
**Next:** a scheduled reconciler for the notes; live voice once there is an
ElevenLabs key.
**Blocked:** `main` does not start until Aditya commits
`apps/server/src/storage/` (hidden by the old `storage/` ignore rule).
