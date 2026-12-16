/**
 * Pre-start microphone check, ported from old Bridge
 * (client/src/lib/micLevel.js and companionVoiceCheck.js).
 *
 * It catches a denied mic, a mute switch or the wrong input, and an ad blocker
 * that blocks ElevenLabs. It does not judge how someone speaks.
 */

/** RMS above this, on a -1..1 time-domain buffer, counts as the mic working. */
export const SPEECH_RMS_THRESHOLD = 0.025;
/** How long above-threshold audio must add up to, across brief dips. */
export const SPEECH_HOLD_MS = 280;
/** The level meter reaches 100% at this RMS. */
export const METER_RMS_FULL = 0.18;

export type MicProblem = "mic_denied" | "mic_unavailable" | "no_audio" | "needs_gesture" | "blocked" | "cancelled";

export function rmsFromTimeDomain(bytes: ArrayLike<number>): number {
  if (!bytes.length) return 0;
  let sum = 0;
  for (let i = 0; i < bytes.length; i++) {
    const v = (bytes[i]! - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / bytes.length);
}

export function stopMediaStream(stream: MediaStream | null | undefined) {
  stream?.getTracks().forEach((track) => track.stop());
}

export async function acquireMicrophone(): Promise<{ ok: true; stream: MediaStream } | { ok: false; reason: MicProblem }> {
  if (!navigator.mediaDevices?.getUserMedia) return { ok: false, reason: "mic_unavailable" };
  try {
    return { ok: true, stream: await navigator.mediaDevices.getUserMedia({ audio: true }) };
  } catch (error) {
    return { ok: false, reason: (error as Error)?.name === "NotAllowedError" ? "mic_denied" : "mic_unavailable" };
  }
}

/** Listens until speech-level audio adds up to SPEECH_HOLD_MS, or the signal aborts. */
export async function listenForSpeech(
  stream: MediaStream,
  { signal, onLevel, timeoutMs = 10_000 }: { signal?: AbortSignal; onLevel?: (rms: number) => void; timeoutMs?: number } = {},
): Promise<{ ok: true } | { ok: false; reason: MicProblem }> {
  if (signal?.aborted) return { ok: false, reason: "cancelled" };
  const ctx = new AudioContext();
  try {
    if (ctx.state === "suspended") await ctx.resume();
    if (ctx.state !== "running") {
      await ctx.close().catch(() => undefined);
      return { ok: false, reason: "needs_gesture" };
    }
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.35;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);

    return await new Promise((resolve) => {
      let heardMs = 0;
      let last = performance.now();
      const started = last;
      let raf = 0;
      let settled = false;
      const finish = (result: { ok: true } | { ok: false; reason: MicProblem }) => {
        if (settled) return;
        settled = true;
        cancelAnimationFrame(raf);
        signal?.removeEventListener("abort", onAbort);
        source.disconnect();
        void ctx.close().catch(() => undefined);
        resolve(result);
      };
      const onAbort = () => finish({ ok: false, reason: "cancelled" });
      signal?.addEventListener("abort", onAbort, { once: true });
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        const rms = rmsFromTimeDomain(data);
        onLevel?.(rms);
        const now = performance.now();
        const dt = Math.min(now - last, 100);
        last = now;
        if (rms >= SPEECH_RMS_THRESHOLD) heardMs += dt;
        if (heardMs >= SPEECH_HOLD_MS) return finish({ ok: true });
        if (now - started > timeoutMs) return finish({ ok: false, reason: "no_audio" });
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
  } catch {
    await ctx.close().catch(() => undefined);
    return { ok: false, reason: "mic_unavailable" };
  }
}

/** Ad blockers usually block ElevenLabs as a network error. Any HTTP reply means it's reachable. */
export async function probeVoiceService(): Promise<boolean> {
  try {
    await fetch("https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=reachability-check");
    return true;
  } catch {
    return false;
  }
}

export function micProblemCopy(reason: MicProblem): { title: string; body: string } {
  switch (reason) {
    case "mic_denied":
      return { title: "Allow the microphone", body: "Allow it in the browser prompt or the address bar, then try again." };
    case "mic_unavailable":
      return { title: "No microphone found", body: "Plug in a microphone or pick one in your browser settings, then try again." };
    case "no_audio":
      return { title: "We couldn't hear you", body: "Unmute your microphone or pick the right input in your browser settings, then try again and say something." };
    case "blocked":
      return { title: "Voice is blocked", body: "An ad blocker or privacy extension is probably blocking the voice service. Pause it for this page, then try again." };
    case "needs_gesture":
      return { title: "Click to continue", body: "Your browser needs a click before it can listen. Try again." };
    default:
      return { title: "Mic check stopped", body: "Try again when you're ready." };
  }
}
