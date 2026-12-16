import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { command, FILES, newMarker, parseOutput, RESULT_MARKER_ENV, RUN_TIMEOUT_MS } from "./protocol";
import type { CodeRunner, RawRunOutput, RunRequest } from "./types";

/**
 * Runs code on this machine with no isolation. Only for automated tests and
 * local development without E2B. Never used in production (see config).
 */
export class LocalRunner implements CodeRunner {
  readonly name = "local";

  constructor(private readonly timeoutMs = RUN_TIMEOUT_MS) {}

  async run(request: RunRequest): Promise<RawRunOutput> {
    const dir = await mkdtemp(path.join(tmpdir(), "interviewer-run-"));
    const files = FILES[request.language];
    const marker = newMarker();
    try {
      await writeFile(path.join(dir, files.solution), request.code);
      await writeFile(path.join(dir, files.harness), files.source);
      await writeFile(path.join(dir, "cases.json"), JSON.stringify(request.cases));
      const [bin, ...args] = command(request.language, request.functionName);
      const started = Date.now();
      const { stdout, timedOut } = await new Promise<{ stdout: string; timedOut: boolean }>((resolve) => {
        execFile(
          bin!,
          args,
          {
            cwd: dir,
            timeout: this.timeoutMs,
            maxBuffer: 32 * 1024 * 1024,
            env: { PATH: process.env.PATH ?? "", [RESULT_MARKER_ENV]: marker },
          },
          (error, out) => resolve({ stdout: String(out ?? ""), timedOut: Boolean(error && "killed" in error && error.killed) }),
        );
      });
      return parseOutput(stdout, marker, Date.now() - started, timedOut);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  async release(): Promise<void> {}
}
