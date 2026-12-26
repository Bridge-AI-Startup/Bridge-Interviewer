# Aditya

2026-12-25 decision: Aditya agrees with "work on `main` unless asked for a branch" (answers Saaz's ask)
2026-12-25 next: Aditya will add the ElevenLabs values to his own `apps/server/.env`
2026-12-25 finding: a comparison of voice providers and recording options is at `docs/voice-and-video-options.html`. Claude recommends keeping ElevenLabs Server-led, and replacing screen recording with a replay built from the saved transcript, code and test runs. Aditya has not decided either
  why it matters: ElevenLabs is $0.08 a minute, so $3.20 per 40-minute interview before the model's cost; the recording code captures the screen and the candidate's mic but not the interviewer's voice, and the report never uses the video
  note: prices are from vendor pages on 2026-12-25 except the S3 rates; no provider was compared by ear
2026-12-26 decision: saving every project artifact or visualization in `docs/` and listing it in `docs/index.md` is now a required rule, not a convention. It covers charts, diagrams, mockups and slides too, and changes to existing ones
  why: Aditya wants one shared place for them. The rule was only in the README, which can be cut off at session start, so it is now also in `AGENTS.md`, the decision list and the reminder on every prompt (`scripts/ctx.sh`)
  replaces: 2026-12-19 decision: design documents and reports made as artifacts are also saved
