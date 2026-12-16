/** Mints single-use conversation tokens for the private ElevenLabs agent. */
export interface VoiceProvider {
  mintToken(): Promise<string>;
}

const API = "https://api.elevenlabs.io";

export class ElevenLabsVoice implements VoiceProvider {
  constructor(
    private readonly apiKey: string,
    private readonly agentId: string,
  ) {}

  async mintToken(): Promise<string> {
    const url = `${API}/v1/convai/conversation/token?agent_id=${encodeURIComponent(this.agentId)}`;
    const response = await fetch(url, { headers: { "xi-api-key": this.apiKey }, signal: AbortSignal.timeout(10_000) });
    if (!response.ok) {
      throw new Error(`ElevenLabs token request failed: ${response.status} ${await response.text().catch(() => "")}`);
    }
    const body = (await response.json()) as { token?: string };
    if (!body.token) throw new Error("ElevenLabs returned no token");
    return body.token;
  }
}
