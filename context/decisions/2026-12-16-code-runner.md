# Code runner: harness in E2B, comparison on the server

**Decision:** run the person's code in an E2B sandbox with a small harness
that calls their function once per test case, with a 2 second limit per case
and 25 seconds per run. The server computes expected answers from a trusted
reference function and compares them.

**Why:** expected answers never enter the sandbox, a slow solution fails only
the big cases, and the same harness runs locally for tests.

**Rejected:** a stdin/stdout format (harder for people used to LeetCode-style
functions); comparing inside the sandbox (leaks answers).

**Note:** with internet off, E2B still accepts outgoing TCP connections and
then sends nothing back. The smoke test checks for real data, not a connect.
