# Code reused from old Bridge

Source: `bridge-assessements/`, commit `17f941f6`. Add a row for each port.
The list of what to port is in [prompts/build.md](prompts/build.md).

| Old file | New file | What changed |
|---|---|---|
| None for sign-in. Old Bridge sign-in code was tied to its User model | | Written new |
| `server/src/services/e2b/graderSandbox.ts` | `apps/server/src/runner/e2b.ts` | Written new from its idea: old code ran whole grader suites; here a harness calls one function per case, and sandboxes have no internet |

| `client/src/lib/micLevel.js`, `companionVoiceCheck.js` | `apps/web/src/lib/micCheck.ts` | TypeScript; the ElevenLabs probe no longer needs a public agent id; gives up after 10 s of silence |
| `client/src/components/proctoring/ProctoringCompanionNotch.jsx` | `apps/web/src/hooks/useInterviewVoice.ts` | Kept the reconnect, transcript buffering and prefixed notes (`[pulse]` became `[interviewer note]`). Token comes from our server. No screen-share nagging |

| `server/src/services/capture/playbackRemux.ts` | `apps/server/src/recording/remux.ts` | `execFile` instead of a shell; returns the duration |
| `client/src/hooks/useScreenCapture.js`, `useVideoRecording.js` | `apps/web/src/hooks/useRecording.ts` | One hook; optional; no frame capture or OCR |
| `server/src/services/evaluation/communication.ts` | `apps/server/src/interviewer/report.ts` | Kept "every citation must match a real moment"; now exact quote matching on event refs, for every rubric item |

## Getting the old code

It is not in this repo. From the project root:

```
git clone https://github.com/Bridge-AI-Startup/bridge-assessements.git
```

## Known traps

- The old client starts the voice agent with a public ID, so usage cannot be
  capped. Here, the server issues a token for each interview.
- The old voice agent gets context from a server webhook, which needs a tunnel
  in development. Here, the browser sends the code directly.
- The old interviewer is told never to give hints. Do not copy that rule.
