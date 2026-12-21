import type { Engine } from "@interviewer/shared";

/** Mints single-use conversation tokens for this app's private ElevenLabs agents. */
export interface VoiceProvider {
  /** Which of the new voice designs have an agent set up. */
  engines: Record<Engine, boolean>;
  /** Null asks for the original design's agent. */
  mintToken(engine?: Engine | null): Promise<string>;
}

const API = "https://api.elevenlabs.io";

export class ElevenLabsVoice implements VoiceProvider {
  readonly engines: Record<Engine, boolean>;

  /**
   * @param agentId The agent that thinks for itself (the original design and engine "agent").
   * @param serverAgentId The agent whose replies our server writes (engine "server"), if set up.
   */
  constructor(
    private readonly apiKey: string,
    private readonly agentId: string,
    private readonly serverAgentId: string | null = null,
  ) {
    this.engines = { agent: true, server: Boolean(serverAgentId) };
  }

  async mintToken(engine: Engine | null = null): Promise<string> {
    const agent = engine === "server" ? this.serverAgentId : this.agentId;
    if (!agent) throw new Error("No ElevenLabs agent is set up for that voice design");
    const url = `${API}/v1/convai/conversation/token?agent_id=${encodeURIComponent(agent)}`;
    const response = await fetch(url, { headers: { "xi-api-key": this.apiKey }, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) {
      throw new Error(`ElevenLabs token request failed: ${response.status} ${await response.text().catch(() => "")}`);
    }
    const body = (await response.json()) as { token?: string };
    if (!body.token) throw new Error("ElevenLabs returned no token");
    return body.token;
  }
}
