# Aditya, now
Updated: 2026-12-26

**Working on:** nothing in progress. Just finished archiving screen recording, the code replay, and giving the report the code from before each test run.
**Next:** the deploy settings for Server-led voice. Also try a spoken interview: voice is set up on his own ElevenLabs account (both designs), not yet tried by voice. His server uses OpenAI for now (`LLM_PROVIDER=openai`) because his Anthropic key is rejected. After that, give spoken interviews the same ending text chat now has (waits on Saaz).
**Open questions:**
- Log every edit for an exact replay? Deferred; decided by whether real users find the 5-second steps frustrating, or replay becomes a main selling point.
**Open asks:**
- Saaz: say if you disagree with the interviewer ending the interview itself, and whether Agent-led can be removed first.
- Saaz: after pulling `main`, rerun `setup:voice` with your tunnel address, or the interviewer opens with only "Hi, thanks for joining."
- Saaz: your uncommitted app-screen changes will need a small merge in `Finished.tsx`, `History.tsx`, `Preflight.tsx` and `Privacy.tsx`.
**Not tested yet:** the replay and new feedback evidence in a spoken interview or one that reaches part 2; browser tests other than `e2e/report.spec.ts` (see tasks.md).
**Where the code is:** `main` at 356d520 is pushed; the interview limits (a730005) are committed locally, not pushed.
