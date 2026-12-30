/**
 * Spoken interviews on your own machine. ElevenLabs must reach this server's
 * voice port from the internet, so this opens a free tunnel to it
 * (localhost.run, over ssh, no account) and points the "local" server-replies
 * agent at the tunnel's address. Leave it running beside `npm run dev`:
 *   npm run dev:voice -w @interviewer/server
 * The address changes every time, which is why the agent is updated each run.
 * The live site's agent is a different one and is never touched.
 */
import { spawn } from "node:child_process";

const port = process.env.VOICE_LLM_PORT || "4010";
if (!process.env.ELEVENLABS_API_KEY || !process.env.VOICE_LLM_SECRET) throw new Error("Set ELEVENLABS_API_KEY and VOICE_LLM_SECRET in apps/server/.env first.");

const tunnel = spawn("ssh", ["-o", "StrictHostKeyChecking=accept-new", "-o", "ServerAliveInterval=30", "-R", `80:localhost:${port}`, "nokey@localhost.run"], { stdio: ["ignore", "pipe", "inherit"] });
let address: string | null = null;
tunnel.stdout.on("data", (chunk: Buffer) => {
  const found = /https:\/\/[a-z0-9.-]+\.lhr\.life/.exec(chunk.toString())?.[0];
  if (!found || found === address) return;
  address = found;
  console.log(`[dev-voice] tunnel open: ${address} -> localhost:${port}`);
  const setup = spawn("npx", ["tsx", "scripts/setup-voice.ts"], { stdio: "inherit", env: { ...process.env, VOICE_LLM_PUBLIC_URL: address, VOICE_AGENT_LABEL: process.env.VOICE_AGENT_LABEL || "local" } });
  setup.on("exit", (code) => console.log(code === 0 ? "[dev-voice] ready. Keep this running while you test; Ctrl+C closes the tunnel." : "[dev-voice] setting up the agent failed, see above."));
});
tunnel.on("exit", (code) => {
  console.log(`[dev-voice] the tunnel closed (${code}). Run this again for a new address.`);
  process.exit(code ?? 1);
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => tunnel.kill());
