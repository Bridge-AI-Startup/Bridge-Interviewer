import { ConversationProvider } from "@elevenlabs/react";
import { describeRun, MAX_HINTS, type SessionDto, type TestRunResult, type TranscriptEntry } from "@interviewer/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Room } from "@/components/room/Room";
import { Button } from "@/components/ui/button";
import { useInterviewVoice } from "@/hooks/useInterviewVoice";
import { useLiveState } from "@/hooks/useLiveState";
import { useRecording } from "@/hooks/useRecording";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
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
/** Text chat: time to read the interviewer's goodbye before the feedback replaces it. */
const READ_GOODBYE_MS = 4000;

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

  // Ended by the interviewer, the clock or in another tab.
  const over = live !== null && live.status !== "in-progress";
  useEffect(() => {
    if (!over) return;
    const load = () => void api.getSession(session.id).then(onEnded, () => undefined);
    if (channel === "voice") load();
    // Repeats until it loads: this component goes away when it does.
    const timer = window.setInterval(load, READ_GOODBYE_MS);
    return () => window.clearInterval(timer);
  }, [channel, onEnded, over, session.id]);

  // The interviewer moved on to a new part: load it, so the screen changes as they introduce it.
  const partIndex = live?.partIndex ?? session.partIndex;
  useEffect(() => {
    if (live?.status === "in-progress" && partIndex > session.partIndex) api.getSession(session.id).then(onChange, () => undefined);
  }, [live?.status, onChange, partIndex, session.id, session.partIndex]);

  const addLines = useCallback((more: TranscriptEntry[]) => setLines((prev) => [...prev, ...more.filter((line) => !prev.some((p) => p.id === line.id))]), []);
  const recording = useRecording(session.id);
  const stopRecording = recording.stop;
  const shared = {
    session,
    onEnded,
    onChange,
    phase: live?.phase ?? session.phase,
    serverOffsetMs: offsetMs,
    board: live?.board,
    headerExtras: session.recording.consent ? <RecordingControl recording={recording} /> : null,
  };
  const hintsUsed = live?.hintsUsed ?? session.hintsUsed;

  if (channel === "voice") {
    return (
      <ConversationProvider>
        <VoiceLive
          {...shared}
          addLines={addLines}
          pendingMove={live?.pendingMove ?? null}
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
          over={over}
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
  board?: { shown: string; version: number };
  headerExtras: React.ReactNode;
  stopRecording: () => Promise<void>;
  addLines: (lines: TranscriptEntry[]) => void;
  pendingMove: import("@interviewer/shared").Move | null;
  refreshLive: () => Promise<unknown>;
  onSwitchToText: () => Promise<void>;
}

function VoiceLive({ session, addLines, pendingMove, refreshLive, onSwitchToText, stopRecording, onChange, ...room }: VoiceLiveProps) {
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
      // Agent-led: the agent writes an example on the board instead of reading symbols aloud.
      show_on_board: async (params: Record<string, unknown>) => {
        const result = await api.showOnBoard(session.id, String(params.text ?? ""));
        void refreshLive();
        return result.text;
      },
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

  return (
    <Room
      session={session}
      {...room}
      onRun={onRun}
      beforeEnd={async () => {
        await voice.stop();
        await stopRecording();
      }}
      interviewerInHeader
      interviewer={({ code, flushCode }) => (
        <VoicePanel voice={voice} code={code} watchCode={watchCode} flushCode={flushCode} flushRef={flushRef} onSwitchToText={onSwitchToText} />
      )}
    />
  );
}

const STATUS_TEXT = {
  idle: "Joining the call…",
  connecting: "Connecting…",
  live: "Live",
  reconnecting: "Reconnecting…",
  failed: "Disconnected",
  ended: "Call ended",
} as const;

function VoicePanel({
  voice,
  code,
  watchCode,
  flushCode,
  flushRef,
  onSwitchToText,
}: {
  voice: ReturnType<typeof useInterviewVoice>;
  code: string;
  watchCode: (code: string) => void;
  flushCode: () => Promise<void>;
  flushRef: React.MutableRefObject<(() => Promise<void>) | null>;
  onSwitchToText: () => Promise<void>;
}) {
  useEffect(() => {
    watchCode(code);
  }, [code, watchCode]);
  useEffect(() => {
    flushRef.current = flushCode;
  }, [flushCode, flushRef]);
  // The call joins by itself: pressing Start was the go-ahead. Asking to resume is safe the
  // first time too (with nothing said yet the interviewer opens as usual), and after a reload it
  // picks the conversation back up. If the browser blocks it, the button below is the way in.
  const joined = useRef(false);
  const { status, retry } = voice;
  useEffect(() => {
    if (joined.current || status !== "idle") return;
    joined.current = true;
    void retry();
  });
  return (
    <section aria-label="Interviewer" className="flex flex-wrap items-center justify-end gap-2">
      {voice.error && (
        <span role="alert" title={voice.error} className="max-w-xs truncate text-xs text-red-700">
          {/permission|not ?allowed/i.test(voice.error) ? "Allow the microphone for this site, then rejoin" : voice.error}
        </span>
      )}
      <span
        data-testid="voice-status"
        className={cn(
          "chip",
          status === "live" && "chip-mark",
          status === "live" ? (voice.isMuted ? "chip-hollow text-ink/50" : voice.isSpeaking ? "chip-pulse text-accent" : "text-pass") : status === "failed" ? "text-red-600" : "chip-pulse text-ink/50",
        )}
      >
        {/* once the call is live the logo stands in for the dot, so the chip reads as the interviewer */}
        {status === "live" && <img src="/logo.png" alt="" width="13" height="13" />}
        {status === "live" ? (voice.isMuted ? "You're muted" : voice.isSpeaking ? "Interviewer speaking" : "Listening") : STATUS_TEXT[status]}
        {status === "live" && !voice.isMuted && voice.isSpeaking && (
          <span className="chip-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </span>
      {status === "live" && (
        <Button size="sm" variant="outline" onClick={() => voice.setMuted(!voice.isMuted)}>
          {voice.isMuted ? "Unmute" : "Mute"}
        </Button>
      )}
      {status === "failed" && (
        <Button size="sm" onClick={() => void retry()}>
          Rejoin the call
        </Button>
      )}
      {status === "failed" && (
        <Button size="sm" variant="ghost" onClick={() => void voice.stop().then(onSwitchToText)}>
          Switch to text
        </Button>
      )}
      {/* No running transcript: a spoken interview is heard, not read. It is still saved for the report. */}
    </section>
  );
}
