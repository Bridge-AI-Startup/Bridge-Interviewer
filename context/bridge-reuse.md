# Code reused from old Bridge

Source: `bridge-assessements/`, commit `17f941f6`. Add a row for each port.
The list of what to port is in [prompts/build.md](prompts/build.md).

| Old file | New file | What changed |
|---|---|---|
| None yet. Milestone 1 was written new: old Bridge sign-in code was tied to its User model | | |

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
