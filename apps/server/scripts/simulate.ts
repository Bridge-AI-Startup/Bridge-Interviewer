/**
 * Plays whole text-mode interviews with an LLM as the candidate, against the
 * real interviewer and director, on a fast-forwarded clock. Writes each
 * transcript, with director notes, hints, phases and runs, to simulations/.
 *   npm run simulate -w apps/server            (all three personas)
 *   npm run simulate -w apps/server -- stuck   (one)
 * Needs local Postgres and an LLM key. Uses the local code runner.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { closeDatabase, connectDatabase } from "../src/db/pool";
import { z } from "zod";
import { getMode } from "@interviewer/shared";
import { loadConfig } from "../src/config";
import type { ServerContext } from "../src/context";
import { createLlm } from "../src/llm";
import { InterviewSession, type InterviewSessionDoc } from "../src/models/interviewSession";
import { getProblem } from "../src/problems";
import { LocalRunner } from "../src/runner/local";
import { listEvents } from "../src/services/events";
import { endByRequest, runCode, saveCode, startInterview } from "../src/services/interview";
import { getLive } from "../src/services/live";
import { postMessage } from "../src/services/conversation";
import { createSession } from "../src/services/sessions";

const PERSONAS = {
  strong:
    "You are a strong candidate. You ask one or two sharp clarifying questions, explain a brute-force idea briefly, then the optimal approach, write clean correct code in steps, test it, and explain complexity clearly. You talk through your thinking.",
  stuck:
    "You are a nervous candidate who gets stuck. You understand the problem slowly, start with a brute-force idea, write buggy code (off-by-one errors, wrong conditions), are confused by failing tests, and sometimes ask for help. With hints you slowly make progress but may not finish.",
  silent:
    "You are a quiet candidate who barely talks. You usually say nothing at all (empty say) and just type code in small steps. When asked a direct question you answer in a few words. You rarely run tests.",
} as const;
type Persona = keyof typeof PERSONAS;

const TURN_MS = 150_000;
const CandidateTurn = z.object({
  say: z.string(),
  code: z.string(),
  run: z.enum(["none", "examples", "hidden"]),
});

const config = loadConfig({ ...process.env, NODE_ENV: "development" });
const llm = createLlm(config);
if (!llm) throw new Error("Set OPENAI_API_KEY or ANTHROPIC_API_KEY in apps/server/.env");

// Its own local database, so made-up interviews never mix with real ones. Create it once: see scripts/migrate.ts.
await connectDatabase(process.env.SIMULATION_DATABASE_URL ?? "postgresql://127.0.0.1:5432/interviewer_simulations");

async function play(persona: Persona) {
  let time = Date.now();
  const ctx: ServerContext = {
    limits: { interviewMinutes: 40, interviewsPerDay: 1000, freeSpokenInterviews: 1000 },
    billing: null,
    runner: new LocalRunner(),
    llm,
    voice: null,
    now: () => new Date(time),
    waitForBackground: true,
  };
  const userId = `sim-${persona}-${Date.now()}`;
  const created = await createSession(ctx, userId, { mode: "coding", difficulty: "medium", language: "python" });
  const started = await startInterview(ctx, userId, created.id, { channel: "text", recording: false });
  const problem = getProblem(started.problem!.id);
  let code = started.problem!.starterCode.python;
  console.log(`[${persona}] ${problem.title}`);

  for (let turn = 0; turn < 20; turn++) {
    const session = (await InterviewSession.findById(created.id).lean<InterviewSessionDoc>())!;
    if (session.status !== "in-progress") break;
    const events = await listEvents(created.id, ["transcript", "test-run"]);
    const recent = events.slice(-14).map((e) =>
      e.type === "transcript" ? `${e.data.speaker === "interviewer" ? "Interviewer" : "You"}: ${e.data.text}` : `[test run] ${e.data.summary}`,
    );
    const move = await llm!.json({
      role: "conversation",
      system: `${PERSONAS[persona]}\nYou are the candidate in a Python coding interview, writing in a shared editor. Each turn covers about two and a half minutes. Reply with what you say (may be empty), the full contents of your editor after this turn (keep it the same if you didn't type), and whether you run tests.`,
      prompt: `Problem: ${problem.title}\n${problem.statement}\n\nFunction: ${problem.functionName.python}(${problem.params.join(", ")})\n\nYour editor now:\n${code}\n\nRecent conversation:\n${recent.join("\n")}`,
      schema: CandidateTurn,
      name: "candidate_turn",
      maxTokens: 3000,
    });
    if (move.code.trim() && move.code !== code) {
      code = move.code;
      await saveCode(ctx, userId, created.id, { code });
    }
    if (move.run !== "none") {
      time += 5_000;
      await runCode(ctx, userId, created.id, { code, kind: move.run }).catch((e) => console.log(`[${persona}] run failed: ${e.message}`));
    }
    if (move.say.trim()) await postMessage(ctx, userId, created.id, { text: move.say.trim() });
    time += TURN_MS;
    await getLive(ctx, userId, created.id);
    process.stdout.write(".");
  }
  const final = await endByRequest(ctx, userId, created.id, {});
  const events = await listEvents(created.id);
  const mode = getMode("coding");
  const mmss = (t: number) => `${Math.floor(t / 60_000)}:${String(Math.floor((t % 60_000) / 1000)).padStart(2, "0")}`;
  const log = events.map((e) => {
    const d = e.data as Record<string, unknown>;
    switch (e.type) {
      case "transcript":
        return `**${mmss(e.t)} ${d.speaker === "interviewer" ? "Interviewer" : "Candidate"}:** ${d.text}`;
      case "phase-change":
        return `*${mmss(e.t)} — phase: ${mode.phases.find((p) => p.id === d.to)?.name} (by ${d.by})*`;
      case "hint":
        return `*${mmss(e.t)} — hint ${d.level} (${d.by})*`;
      case "test-run":
        return `*${mmss(e.t)} — ${d.summary}*`;
      case "note":
        return `*${mmss(e.t)} — ${d.text}*`;
      default:
        return null;
    }
  });
  const run = final.latestRun;
  const doc = `# Simulated interview: ${persona} candidate\n\nProblem: ${problem.title} (medium, Python). Interviewer and director: ${llm!.provider} ${llm!.model("conversation")}. Candidate played by the same model. One candidate turn is about 2.5 minutes.\n\nFinal tests: ${run ? `${run.passed} of ${run.total}` : "no code"}. Hints used: ${final.hintsUsed}.\n\n${log.filter(Boolean).join("\n\n")}\n\n## Final code\n\n\`\`\`python\n${code}\n\`\`\`\n`;
  await mkdir("simulations", { recursive: true });
  await writeFile(`simulations/${persona}.md`, doc);
  console.log(`\n[${persona}] done: simulations/${persona}.md`);
}

const chosen = (process.argv.slice(2).filter((a) => a in PERSONAS) as Persona[]);
await Promise.all((chosen.length ? chosen : (Object.keys(PERSONAS) as Persona[])).map(play));
await closeDatabase();
