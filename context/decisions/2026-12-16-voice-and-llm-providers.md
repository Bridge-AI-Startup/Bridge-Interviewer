# Voice on ElevenLabs, text mode as fallback, LLM pluggable

**Decision:** build voice on a new, private ElevenLabs agent as planned, even
though we have no ElevenLabs API key yet. Every interview can also run in
text mode, which uses the same prompt through our own LLM call. The LLM is
pluggable: Anthropic when its key is set, otherwise OpenAI.

**Why:** the app is usable and testable today with the OpenAI key we have,
and switching to the planned Anthropic models needs only a key.

**Rejected:** reusing old Bridge's agent (it is public and can't be capped);
OpenAI realtime voice (a second voice stack to maintain).

**To do:** add `ELEVENLABS_API_KEY`, run `npm run setup:voice -w apps/server`,
set `ELEVENLABS_AGENT_ID`, then test live voice. Not tested yet.
