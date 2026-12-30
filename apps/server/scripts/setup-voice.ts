/**
 * Creates or updates this app's private ElevenLabs agents. Run after setting
 * ELEVENLABS_API_KEY in apps/server/.env:
 *   npm run setup:voice -w apps/server
 * Then put the printed ids in apps/server/.env. Never reuse old Bridge's
 * agent, tools or secrets: they live in the same ElevenLabs account, and this
 * script only touches things it finds by the names below.
 *
 * Two agents, one per voice design:
 * - "Practice interviewer" (ELEVENLABS_AGENT_ID): thinks for itself with a
 *   model ElevenLabs hosts, and reads our record through client tools.
 * - "Practice interviewer (server replies)" (ELEVENLABS_SERVER_AGENT_ID):
 *   only listens and speaks. ElevenLabs asks our server for every reply, so
 *   the server must be reachable from the internet. Made only when
 *   VOICE_LLM_PUBLIC_URL and VOICE_LLM_SECRET are set. In development the
 *   address comes from a tunnel to VOICE_LLM_PORT and changes when the tunnel
 *   restarts: `npm run dev:voice` opens one and runs this script for it.
 *
 * The live server and each developer's machine need their own server-replies
 * agent, because an agent holds one address. VOICE_AGENT_LABEL=local makes or
 * updates "Practice interviewer (server replies, local)" and leaves the live
 * one alone. The agent is found by its name, never by the id in .env, so a
 * run for one can't repoint the other.
 *
 * The agents hold only placeholder prompts: the server writes the real prompt
 * and first message for each interview. The browser sends the prompt as an
 * override and the first message as the variable opening_line.
 */
const API = "https://api.elevenlabs.io";
const key = process.env.ELEVENLABS_API_KEY;
if (!key) throw new Error("Set ELEVENLABS_API_KEY in apps/server/.env first.");
const voiceId = process.env.ELEVENLABS_VOICE_ID; // Optional: pick a voice from your ElevenLabs library.
/** The model the first agent thinks with. Any id from ElevenLabs' list. */
const agentLlm = process.env.ELEVENLABS_AGENT_LLM || "claude-sonnet-5-5";
const publicUrl = process.env.VOICE_LLM_PUBLIC_URL?.replace(/\/+$/, "");
const llmSecret = process.env.VOICE_LLM_SECRET;
const SECRET_NAME = "interviewer_voice_llm_secret";
const label = process.env.VOICE_AGENT_LABEL?.trim();
if (label && !/^[a-z0-9-]{1,20}$/.test(label)) throw new Error("VOICE_AGENT_LABEL: lower-case letters, digits and dashes only.");
const SERVER_AGENT_NAME = `Practice interviewer (server replies${label ? `, ${label}` : ""})`;

async function call(method: string, path: string, body?: unknown) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { "xi-api-key": key!, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path} failed: ${response.status} ${text}`);
  return text ? JSON.parse(text) : {};
}

/** Creates a client tool, or updates the one with this name. */
async function clientTool(name: string, description: string, properties: Record<string, unknown>, required: string[]): Promise<string> {
  const tool_config = { type: "client", name, description, expects_response: true, response_timeout_secs: 10, parameters: { type: "object", properties, required } };
  const existing = ((await call("GET", "/v1/convai/tools")).tools ?? []).find(
    (t: { id: string; tool_config?: { name?: string; type?: string } }) => t.tool_config?.name === name && t.tool_config?.type === "client",
  );
  if (existing) {
    await call("PATCH", `/v1/convai/tools/${existing.id}`, { tool_config });
    console.log(`Updated client tool ${name}: ${existing.id}`);
    return existing.id;
  }
  const created = await call("POST", "/v1/convai/tools", { tool_config });
  console.log(`Created client tool ${name}: ${created.id}`);
  return created.id;
}

// Hints have no tool: the interviewer has the prepared hints in its notes and helps by its own judgement.
const workTool = await clientTool(
  "look_at_work",
  "Look at the candidate's screen: their full current code with line numbers, the latest test run, the board and the time left. Call it before saying anything specific about their code, and whenever you are unsure what they have now.",
  { reason: { type: "string", description: "What you want to check, in a few words." } },
  [],
);
const nextPartTool = await clientTool(
  "next_part",
  "Move the candidate on to the next prepared part of the problem. Their screen switches to it, and you get the new part back to introduce. Call it only after the current part's hidden tests have all passed and you have discussed it. Don't ask the candidate first, and don't describe the next part before calling: you don't know it until this returns.",
  { reason: { type: "string", description: "Why now, in a few words." } },
  [],
);
const boardTool = await clientTool(
  "show_on_board",
  "Write on the board beside the candidate's code, replacing what you wrote before. Use it whenever you would otherwise say brackets, symbols, code or a specific input out loud: put the example on the board, then talk about it. Keep it to one small example in a few short lines of plain text, with spaces between characters. Never put a solution or code that solves the problem on it.",
  { text: { type: "string", description: "Exactly what to show, as plain text. Line breaks are kept." } },
  ["text"],
);

const conversation = {
  max_duration_seconds: 2700,
  // audio is the interviewer's voice: without it the call connects and stays silent.
  // vad_score tells the browser the moment the candidate starts to speak.
  client_events: ["audio", "conversation_initiation_metadata", "user_transcript", "agent_response", "agent_response_correction", "interruption", "client_tool_call", "vad_score"],
};
// Silence while someone codes is normal: wait as long as allowed before the agent takes a turn on its own.
const turn = { turn_timeout: 30 };
// 1 is the voice's normal pace; ElevenLabs accepts about 0.7 to 1.2.
const speed = Number(process.env.ELEVENLABS_VOICE_SPEED ?? 1.2);
const tts = { tts: { ...(voiceId ? { voice_id: voiceId } : {}), speed } };
// Filled in by the browser for each call. ElevenLabs can refuse a first_message override even when it is allowed below.
const FIRST_MESSAGE = "{{opening_line}}";
const overrides = { conversation_config_override: { agent: { first_message: true, prompt: { prompt: true } } } };

async function agent(name: string, existing: string | undefined, envName: string, body: Record<string, unknown>): Promise<string> {
  if (existing) {
    await call("PATCH", `/v1/convai/agents/${encodeURIComponent(existing)}`, { name, ...body });
    console.log(`Updated agent "${name}": ${existing}`);
    return existing;
  }
  const created = await call("POST", "/v1/convai/agents/create", { name, ...body });
  console.log(`Created agent "${name}". Add this to apps/server/.env:\n${envName}=${created.agent_id}`);
  return created.agent_id;
}

const thinking = await agent("Practice interviewer", process.env.ELEVENLABS_AGENT_ID, "ELEVENLABS_AGENT_ID", {
  conversation_config: {
    agent: {
      first_message: FIRST_MESSAGE,
      language: "en",
      prompt: {
        prompt: "You are a technical interviewer. Wait for instructions.",
        llm: agentLlm,
        reasoning_effort: "low",
        tool_ids: [workTool, nextPartTool, boardTool],
        // Lets the agent stay quiet when the system tells it something that can wait.
        built_in_tools: { skip_turn: { name: "skip_turn", description: "", params: { system_tool_type: "skip_turn" } } },
      },
    },
    ...tts,
    turn,
    conversation,
  },
  platform_settings: { auth: { enable_auth: true }, overrides },
});

let speaking: string | null = null;
if (publicUrl && llmSecret) {
  const secrets = ((await call("GET", "/v1/convai/secrets")).secrets ?? []) as { secret_id: string; name: string }[];
  let secretId = secrets.find((s) => s.name === SECRET_NAME)?.secret_id;
  if (secretId) await call("PATCH", `/v1/convai/secrets/${secretId}`, { type: "update", name: SECRET_NAME, value: llmSecret });
  else secretId = (await call("POST", "/v1/convai/secrets", { type: "new", name: SECRET_NAME, value: llmSecret })).secret_id as string;

  const named = ((await call("GET", `/v1/convai/agents?page_size=100&search=${encodeURIComponent("Practice interviewer (server replies")}`)).agents ?? []) as { agent_id: string; name: string }[];
  const mine = named.find((a) => a.name === SERVER_AGENT_NAME)?.agent_id;
  speaking = await agent(SERVER_AGENT_NAME, mine, "ELEVENLABS_SERVER_AGENT_ID", {
    conversation_config: {
      agent: {
        first_message: FIRST_MESSAGE,
        language: "en",
        prompt: {
          prompt: "The server writes every reply.",
          llm: "custom-llm",
          custom_llm: { url: publicUrl, model_id: "interviewer", api_key: { secret_id: secretId } },
          tool_ids: [],
          // Without this, a slow reply is handed to a model ElevenLabs hosts, and the candidate hears both answers.
          backup_llm_config: { preference: "disabled" },
          // How long to wait for our server to start answering; 15 is the most ElevenLabs allows.
          cascade_timeout_seconds: 15,
        },
      },
      ...tts,
      turn,
      conversation,
    },
    platform_settings: { auth: { enable_auth: true }, overrides: { ...overrides, custom_llm_extra_body: true } },
  });
  if (speaking !== process.env.ELEVENLABS_SERVER_AGENT_ID) {
    console.log(`\nThis machine's .env has a different ELEVENLABS_SERVER_AGENT_ID. To use "${SERVER_AGENT_NAME}" here, set:\nELEVENLABS_SERVER_AGENT_ID=${speaking}\n`);
  }
} else {
  console.log("Skipped the server-replies agent: set VOICE_LLM_SECRET and VOICE_LLM_PUBLIC_URL to make it.");
}

// Read both back, so a setting the API ignored shows up here and not mid-interview.
for (const id of [thinking, speaking]) {
  if (!id) continue;
  const saved = await call("GET", `/v1/convai/agents/${encodeURIComponent(id)}`);
  const prompt = saved.conversation_config?.agent?.prompt ?? {};
  console.log(
    `${saved.name}: model ${prompt.llm}${prompt.custom_llm ? ` at ${prompt.custom_llm.url}` : ""}, tools ${(prompt.tools ?? []).map((t: { name: string }) => t.name).join(", ") || "none"}, ` +
      `backup model ${prompt.backup_llm_config?.preference ?? "default"}, waits ${prompt.cascade_timeout_seconds}s for a reply, skip_turn ${prompt.built_in_tools?.skip_turn ? "on" : "off"}, turn timeout ${saved.conversation_config?.turn?.turn_timeout}s, ` +
      `extra body ${saved.platform_settings?.overrides?.custom_llm_extra_body ? "on" : "off"}`,
  );
}
