import { ConversationProvider } from "@elevenlabs/react";
import { describeRun, MAX_HINTS, type SessionDto, type TestRunResult, type TranscriptEntry } from "@interviewer/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Room } from "@/components/room/Room";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/field";
import { useInterviewVoice } from "@/hooks/useInterviewVoice";
import { useLiveState } from "@/hooks/useLiveState";
import { useRecording } from "@/hooks/useRecording";
import { api, errorMessage } from "@/lib/api";
import { describeChange, fullCopy } from "@/lib/codeChange";
import { HintButton } from "./HintButton";
import { RecordingControl } from "./RecordingControl";
import { TextInterviewer } from "./TextInterviewer";

const CODE_CONTEXT_DELAY_MS = 8000;
/** Agent-led: tell the agent what changed at each short pause in typing. */
const CODE_CHANGE_DELAY_MS = 600;
/** Agent-led: after this many change notes, send a full copy so the agent's picture can't drift. */
const FULL_COPY_EVERY = 12;
const MAX_CODE_CONTEXT = 6000;

export function Live({
  session,
  onEnded,
  onChange,
}: {
  session: SessionDto;
  onEnded: (s: SessionDto) => void;
  /** The interview moved on (a new part, or a part passed): show the fresh copy. */
  onChange: (s: SessionDto) => void;
}) {
  const [channel, setChannel] = useState(session.channel ?? "text");
  const [lines, setLines] = useState<TranscriptEntry[]>([]);
  const { live, offsetMs, refresh } = useLiveState(session.id);

  const reloadTranscript = useCallback(() => {
    api.transcript(session.id).then(setLines, () => undefined);
  }, [session.id]);
  useEffect(reloadTranscript, [reloadTranscript]);

  // Text mode: the director's messages arrive through the server.
  const known = lines.length;
  useEffect(() => {
    if (channel === "text" && live && live.transcriptCount > known) reloadTranscript();
  }, [channel, live, known, reloadTranscript]);

  // Ended by the clock or in another tab.
  useEffect(() => {
    if (live && live.status !== "in-progress") api.getSession(session.id).then(onEnded, () => undefined);
  }, [live, onEnded, session.id]);

  // The interviewer moved on to a new part: load it, so the screen changes as they introduce it.
  const partIndex = live?.partIndex ?? session.partIndex;
  useEffect(() => {
    if (live?.status === "in-progress" && partIndex > session.partIndex) api.getSession(session.id).then(onChange, () => undefined);
  }, [live?.status, onChange, partIndex, session.id, session.partIndex]);

  const addLines = useCallback((more: TranscriptEntry[]) => setLines((prev) => [...prev, ...more]), []);
  const recording = useRecording(session.id);
  const stopRecording = recording.stop;
  const shared = {
    session,
    onEnded,
    onChange,
    phase: live?.phase ?? session.phase,
    serverOffsetMs: offsetMs,
    headerExtras: session.recording.consent ? <RecordingControl recording={recording} /> : null,
  };
  const hintsUsed = live?.hintsUsed ?? session.hintsUsed;

  if (channel === "voice") {
    return (
      <ConversationProvider>
        <VoiceLive
          {...shared}
          lines={lines}
          addLines={addLines}
          pendingMove={live?.pendingMove ?? null}
          hintsUsed={hintsUsed}
          refreshLive={refresh}
          stopRecording={stopRecording}
          onSwitchToText={async () => {
            await api.switchToText(session.id);
            setChannel("text");
          }}
        />
      </ConversationProvider>
    );
  }

  return (
    <Room
      {...shared}
      beforeEnd={stopRecording}
      interviewer={({ flushCode }) => (
        <TextInterviewer
          sessionId={session.id}
          lines={lines}
          onLines={addLines}
          flushCode={flushCode}
          extras={
            <HintButton
              used={hintsUsed}
              max={MAX_HINTS}
              onHint={async () => {
                await flushCode();
                const { lines: more } = await api.hint(session.id);
                addLines(more);
                await refresh();
              }}
            />
          }
        />
      )}
    />
  );
}

function codeContext(code: string) {
  const clipped = code.length > MAX_CODE_CONTEXT ? `${code.slice(0, MAX_CODE_CONTEXT)}\n… (cut)` : code;
  return `<candidate_code>\n${clipped}\n</candidate_code>`;
}

interface VoiceLiveProps {
  session: SessionDto;
  onEnded: (s: SessionDto) => void;
  onChange: (s: SessionDto) => void;
  phase: string | null;
  serverOffsetMs: number;
  headerExtras: React.ReactNode;
  stopRecording: () => Promise<void>;
  lines: TranscriptEntry[];
  addLines: (lines: TranscriptEntry[]) => void;
  pendingMove: import("@interviewer/shared").Move | null;
  hintsUsed: number;
  refreshLive: () => Promise<unknown>;
  onSwitchToText: () => Promise<void>;
}

function VoiceLive({ session, lines, addLines, pendingMove, hintsUsed, refreshLive, onSwitchToText, stopRecording, onChange, ...room }: VoiceLiveProps) {
  const [hintError, setHintError] = useState<string | null>(null);
  // Which design this interview uses: "agent" (agent-led), "server" (server-led) or null (the original).
  const engine = session.engine;
  const flushRef = useRef<(() => Promise<void>) | null>(null);
  const latestCode = useRef<string | null>(null);
  /** Agent-led: the code as the agent last saw it. */
  const agentCode = useRef<string | null>(null);
  const notesSinceFull = useRef(0);
  const speechStart = useRef<() => void>(() => undefined);
  const clientTools = useMemo(
    () => ({
      // Agent-led: the agent asks for the record before it talks about the code.
      look_at_work: async () => {
        await flushRef.current?.().catch(() => undefined);
        const work = await api.work(session.id);
        agentCode.current = latestCode.current;
        notesSinceFull.current = 0;
        return work;
      },
      // Called by the agent when the candidate asks for a hint out loud.
      request_hint: async (params: Record<string, unknown>) => {
        const { hint } = await api.hint(session.id, String(params.reason ?? ""));
        void refreshLive();
        return hint.level
          ? `Hint ${hint.level} of ${MAX_HINTS}. Offer it as a guiding question in your own words, never word for word, and never give the full solution: ${hint.text}`
          : hint.text;
      },
      // Agent-led: the agent moves the candidate on to the next part. The screen
      // switches here, and the agent gets the new part back to introduce.
      next_part: async () => {
        await flushRef.current?.().catch(() => undefined);
        const { result, session: fresh } = await api.nextPart(session.id);
        if (result.advanced) onChange(fresh);
        return result.text;
      },
    }),
    [onChange, refreshLive, session.id],
  );
  const voice = useInterviewVoice(session.id, {
    onLine: (line) => addLines([{ ...line, id: `local-${Date.now()}-${Math.random()}`, t: 0 }]),
    clientTools,
    onSpeechStart: () => speechStart.current(),
  });
  const lastSentCode = useRef<string | null>(null);
  const codeTimer = useRef<number | undefined>(undefined);
  const delivered = useRef(new Set<string>());
  const { sendContext, sendNote, status, isSpeaking } = voice;

  // Pass the director's move to the agent at a quiet moment (or now, if urgent).
  useEffect(() => {
    if (!pendingMove || delivered.current.has(pendingMove.id)) return;
    if (status !== "live" || (isSpeaking && !pendingMove.urgent)) return;
    if (sendNote(pendingMove.say)) {
      delivered.current.add(pendingMove.id);
      void api.ackMove(session.id, pendingMove.id, true).then(() => refreshLive(), () => undefined);
    }
  }, [isSpeaking, pendingMove, refreshLive, sendNote, session.id, status]);

  const live = status === "live";

  /** Agent-led: tells the agent what changed since it last saw the code. */
  const sendCode = useCallback(() => {
    window.clearTimeout(codeTimer.current);
    const code = latestCode.current;
    if (!live || code == null || code === agentCode.current) return;
    const change =
      agentCode.current != null && notesSinceFull.current < FULL_COPY_EVERY ? describeChange(agentCode.current, code) : null;
    if (!sendContext(change ?? fullCopy(code))) return;
    notesSinceFull.current = change ? notesSinceFull.current + 1 : 0;
    agentCode.current = code;
  }, [live, sendContext]);

  // Agent-led: a call that has just connected starts from a full copy.
  useEffect(() => {
    if (engine !== "agent" || !live) return;
    agentCode.current = null;
    sendCode();
  }, [engine, live, sendCode]);

  // When the candidate starts to speak, bring the interviewer's picture up to
  // date before they finish the sentence: the agent's copy (agent-led) and the
  // server's record (both designs).
  useEffect(() => {
    speechStart.current = () => {
      if (!engine) return;
      if (engine === "agent") sendCode();
      void flushRef.current?.().catch(() => undefined);
    };
  }, [engine, sendCode]);

  const watchCode = useCallback(
    (code: string) => {
      latestCode.current = code;
      // Server-led: the server reads the record itself for every reply.
      if (engine === "server") return;
      if (engine === "agent") {
        window.clearTimeout(codeTimer.current);
        codeTimer.current = window.setTimeout(sendCode, CODE_CHANGE_DELAY_MS);
        return;
      }
      if (code === lastSentCode.current) return;
      window.clearTimeout(codeTimer.current);
      codeTimer.current = window.setTimeout(() => {
        lastSentCode.current = code;
        sendContext(codeContext(code));
      }, CODE_CONTEXT_DELAY_MS);
    },
    [engine, sendCode, sendContext],
  );
  useEffect(() => () => window.clearTimeout(codeTimer.current), []);

  const onRun = (run: TestRunResult) => {
    if (engine !== "server") sendContext(`<latest_test_run>${describeRun(run)}</latest_test_run>`);
  };

  const askForHint = async () => {
    setHintError(null);
    try {
      const { hint } = await api.hint(session.id, "pressed the hint button");
      await refreshLive();
      const note = hint.level
        ? `The candidate pressed the hint button. Give hint ${hint.level} of ${MAX_HINTS} as a guiding question in your own words: ${hint.text}`
        : hint.text;
      if (!sendNote(note)) setHintError(hint.level ? `Hint: ${hint.text}` : hint.text);
    } catch (err) {
      setHintError(errorMessage(err, "Couldn't get a hint."));
    }
  };

  return (
    <Room
      session={session}
      {...room}
      onRun={onRun}
      beforeEnd={async () => {
        await voice.stop();
        await stopRecording();
      }}
      interviewer={({ code, flushCode }) => (
        <VoicePanel voice={voice} lines={lines} code={code} watchCode={watchCode} flushCode={flushCode} flushRef={flushRef} onSwitchToText={onSwitchToText}>
          <HintButton used={hintsUsed} max={MAX_HINTS} onHint={askForHint} />
          {hintError && <p className="text-sm text-stone-600">{hintError}</p>}
        </VoicePanel>
      )}
    />
  );
}

const STATUS_TEXT = {
  idle: "Not connected",
  connecting: "Connecting…",
  live: "Live",
  reconnecting: "Reconnecting…",
  failed: "Disconnected",
  ended: "Call ended",
} as const;

function VoicePanel({
  voice,
  lines,
  code,
  watchCode,
  flushCode,
  flushRef,
  onSwitchToText,
  children,
}: {
  voice: ReturnType<typeof useInterviewVoice>;
  lines: TranscriptEntry[];
  code: string;
  watchCode: (code: string) => void;
  flushCode: () => Promise<void>;
  flushRef: React.MutableRefObject<(() => Promise<void>) | null>;
  onSwitchToText: () => Promise<void>;
  children?: React.ReactNode;
}) {
  useEffect(() => {
    watchCode(code);
  }, [code, watchCode]);
  useEffect(() => {
    flushRef.current = flushCode;
  }, [flushCode, flushRef]);
  const firstTime = lines.length === 0;
  return (
    <section aria-label="Interviewer" className="flex flex-col gap-3 border-t border-stone-200 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">
          Interviewer{" "}
          <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-normal text-stone-600" data-testid="voice-status">
            {STATUS_TEXT[voice.status]}
            {voice.status === "live" && (voice.isSpeaking ? " · speaking" : " · listening")}
          </span>
        </h2>
        <div className="flex gap-2">
          {voice.status === "live" && (
            <Button size="sm" variant="outline" onClick={() => voice.setMuted(!voice.isMuted)}>
              {voice.isMuted ? "Unmute" : "Mute"}
            </Button>
          )}
          {(voice.status === "idle" || voice.status === "failed") && (
            <Button size="sm" onClick={() => void (voice.status === "idle" && firstTime ? voice.connect() : voice.retry())}>
              {voice.status === "idle" ? (firstTime ? "Join the call" : "Rejoin the call") : "Retry"}
            </Button>
          )}
        </div>
      </div>
      {voice.error && <ErrorText>{voice.error}</ErrorText>}
      {voice.status === "failed" && (
        <Button size="sm" variant="ghost" onClick={() => void voice.stop().then(onSwitchToText)}>
          Switch to text chat instead
        </Button>
      )}
      {/* No running transcript here: a spoken interview is heard, not read. It is still saved for the report. */}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </section>
  );
}
