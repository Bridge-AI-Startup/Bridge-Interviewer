import { CommandExitError, Sandbox, TimeoutError } from "e2b";
import { command, FILES, newMarker, parseOutput, RESULT_MARKER_ENV, RUN_TIMEOUT_MS } from "./protocol";
import type { CodeRunner, RawRunOutput, RunRequest } from "./types";

const WORK_DIR = "/home/user/work";

/**
 * One E2B sandbox per interview, created on the first run, reused after that
 * and killed when the interview ends. Sandboxes have no internet access and
 * no secrets. If the server restarts, an orphaned sandbox expires on its own.
 */
export class E2BRunner implements CodeRunner {
  readonly name = "e2b";
  private readonly sandboxes = new Map<string, Promise<Sandbox>>();
  private readonly queues = new Map<string, Promise<unknown>>();

  constructor(
    private readonly apiKey: string,
    private readonly sandboxLifetimeMs: number,
  ) {}

  private sandboxFor(sessionId: string): Promise<Sandbox> {
    let sandbox = this.sandboxes.get(sessionId);
    if (!sandbox) {
      sandbox = Sandbox.create({
        apiKey: this.apiKey,
        timeoutMs: this.sandboxLifetimeMs,
        allowInternetAccess: false,
        metadata: { purpose: "practice-interview" },
      });
      sandbox.catch(() => this.sandboxes.delete(sessionId));
      this.sandboxes.set(sessionId, sandbox);
    }
    return sandbox;
  }

  /** Runs for one session happen one at a time. */
  run(request: RunRequest): Promise<RawRunOutput> {
    const previous = this.queues.get(request.sessionId) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(() => this.runNow(request));
    this.queues.set(request.sessionId, next);
    return next;
  }

  private async runNow(request: RunRequest, retried = false): Promise<RawRunOutput> {
    const sandbox = await this.sandboxFor(request.sessionId);
    const files = FILES[request.language];
    const marker = newMarker();
    const started = Date.now();
    try {
      await sandbox.files.write([
        { path: `${WORK_DIR}/${files.solution}`, data: request.code },
        { path: `${WORK_DIR}/${files.harness}`, data: files.source },
        { path: `${WORK_DIR}/cases.json`, data: JSON.stringify(request.cases) },
      ]);
      const result = await sandbox.commands.run(command(request.language, request.functionName).join(" "), {
        cwd: WORK_DIR,
        timeoutMs: RUN_TIMEOUT_MS,
        envs: { [RESULT_MARKER_ENV]: marker },
      });
      return parseOutput(result.stdout, marker, Date.now() - started, false);
    } catch (error) {
      if (error instanceof CommandExitError) {
        return parseOutput(error.stdout, marker, Date.now() - started, false);
      }
      if (error instanceof TimeoutError) {
        // The command ran out of time; the sandbox itself may still be fine.
        return parseOutput("", marker, Date.now() - started, true);
      }
      // The sandbox may have expired or died. Start a new one once.
      this.sandboxes.delete(request.sessionId);
      if (!retried) return this.runNow(request, true);
      throw error;
    }
  }

  async release(sessionId: string): Promise<void> {
    const sandbox = this.sandboxes.get(sessionId);
    this.sandboxes.delete(sessionId);
    this.queues.delete(sessionId);
    if (!sandbox) return;
    try {
      await (await sandbox).kill();
    } catch {
      // Already gone.
    }
  }
}
