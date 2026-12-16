/**
 * Creates or updates this app's private ElevenLabs agent. Run after setting
 * ELEVENLABS_API_KEY in apps/server/.env:
 *   npm run setup:voice -w apps/server
 * Then put the printed id in ELEVENLABS_AGENT_ID. Never reuse old Bridge's agent.
 *
 * The agent itself holds only a placeholder prompt: the server sends the real
 * prompt and first message for each interview as overrides.
 */
const API = "https://api.elevenlabs.io";
const key = process.env.ELEVENLABS_API_KEY;
if (!key) throw new Error("Set ELEVENLABS_API_KEY in apps/server/.env first.");
const existingAgent = process.env.ELEVENLABS_AGENT_ID;
const voiceId = process.env.ELEVENLABS_VOICE_ID; // Optional: pick a voice from your ElevenLabs library.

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

const hintTool = await call("POST", "/v1/convai/tools", {
  tool_config: {
    type: "client",
    name: "request_hint",
    description:
      "Get the next hint for the candidate from the interview system. Call it only when the candidate asks for a hint or has been stuck for a while and agrees to one. Paraphrase the returned hint as a guiding question; never read it word for word.",
    expects_response: true,
    response_timeout_secs: 10,
    parameters: {
      type: "object",
      properties: { reason: { type: "string", description: "Why a hint is needed, in a few words." } },
      required: ["reason"],
    },
  },
});
console.log(`Created client tool request_hint: ${hintTool.id}`);

const agent = {
  name: "Practice interviewer",
  conversation_config: {
    agent: {
      first_message: "Hi, thanks for joining.",
      language: "en",
      prompt: { prompt: "You are a technical interviewer. Wait for instructions.", tool_ids: [hintTool.id] },
    },
    ...(voiceId ? { tts: { voice_id: voiceId } } : {}),
    conversation: {
      max_duration_seconds: 2700,
      client_events: ["conversation_initiation_metadata", "user_transcript", "agent_response", "agent_response_correction", "interruption", "client_tool_call"],
    },
  },
  platform_settings: {
    auth: { enable_auth: true },
    overrides: { conversation_config_override: { agent: { first_message: true, prompt: { prompt: true } } } },
  },
};

if (existingAgent) {
  await call("PATCH", `/v1/convai/agents/${encodeURIComponent(existingAgent)}`, agent);
  console.log(`Updated agent ${existingAgent}.`);
} else {
  const created = await call("POST", "/v1/convai/agents/create", agent);
  console.log(`Created agent. Add this to apps/server/.env:\nELEVENLABS_AGENT_ID=${created.agent_id}`);
}
