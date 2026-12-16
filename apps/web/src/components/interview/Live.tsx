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
import { HintButton } from "./HintButton";
import { RecordingControl } from "./RecordingControl";
import { TextInterviewer } from "./TextInterviewer";
import { TranscriptView } from "./TranscriptView";

const CODE_CONTEXT_DELAY_MS = 8000;
const MAX_CODE_CONTEXT = 6000;

export function Live({ session, onEnded }: { session: SessionDto; onEnded: (s: SessionDto) => void }) {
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

  const addLines = useCallback((more: TranscriptEntry[]) => setLines((prev) => [...prev, ...more]), []);
  const recording = useRecording(session.id);
  const stopRecording = recording.stop;
  const shared = {
    session,
    onEnded,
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

function VoiceLive({ session, lines, addLines, pendingMove, hintsUsed, refreshLive, onSwitchToText, stopRecording, ...room }: VoiceLiveProps) {
  const [hintError, setHintError] = useState<string | null>(null);
  const clientTools = useMemo(
    () => ({
      // Called by the agent when the candidate asks for a hint out loud.
      request_hint: async (params: Record<string, unknown>) => {
        const { hint } = await api.hint(session.id, String(params.reason ?? ""));
        void refreshLive();
        return hint.level
          ? `Hint ${hint.level} of ${MAX_HINTS}. Offer it as a guiding question in your own words, never word for word, and never give the full solution: ${hint.text}`
          : hint.text;
      },
    }),
    [refreshLive, session.id],
  );
  const voice = useInterviewVoice(session.id, {
    onLine: (line) => addLines([{ ...line, id: `local-${Date.now()}-${Math.random()}`, t: 0 }]),
    clientTools,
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

  const watchCode = useCallback(
    (code: string) => {
      if (code === lastSentCode.current) return;
      window.clearTimeout(codeTimer.current);
      codeTimer.current = window.setTimeout(() => {
        lastSentCode.current = code;
        sendContext(codeContext(code));
      }, CODE_CONTEXT_DELAY_MS);
    },
    [sendContext],
  );
  useEffect(() => () => window.clearTimeout(codeTimer.current), []);

  const onRun = (run: TestRunResult) => sendContext(`<latest_test_run>${describeRun(run)}</latest_test_run>`);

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
      interviewer={({ code }) => (
        <VoicePanel voice={voice} lines={lines} code={code} watchCode={watchCode} onSwitchToText={onSwitchToText}>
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
  onSwitchToText,
  children,
}: {
  voice: ReturnType<typeof useInterviewVoice>;
  lines: TranscriptEntry[];
  code: string;
  watchCode: (code: string) => void;
  onSwitchToText: () => Promise<void>;
  children?: React.ReactNode;
}) {
  useEffect(() => {
    watchCode(code);
  }, [code, watchCode]);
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
      <div className="flex flex-wrap items-center gap-2">{children}</div>
      <TranscriptView lines={lines} />
    </section>
  );
}
