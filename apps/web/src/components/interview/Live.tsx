import { ConversationProvider } from "@elevenlabs/react";
import { describeRun, type SessionDto, type TestRunResult, type TranscriptEntry } from "@interviewer/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { Room } from "@/components/room/Room";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/field";
import { useInterviewVoice } from "@/hooks/useInterviewVoice";
import { api } from "@/lib/api";
import { TextInterviewer } from "./TextInterviewer";
import { TranscriptView } from "./TranscriptView";

const CODE_CONTEXT_DELAY_MS = 8000;
const MAX_CODE_CONTEXT = 6000;

export function Live({ session, onEnded }: { session: SessionDto; onEnded: (s: SessionDto) => void }) {
  const [channel, setChannel] = useState(session.channel ?? "text");
  const [lines, setLines] = useState<TranscriptEntry[]>([]);

  useEffect(() => {
    let current = true;
    api.transcript(session.id).then((l) => current && setLines(l), () => undefined);
    return () => {
      current = false;
    };
  }, [session.id]);

  const addLines = useCallback((more: TranscriptEntry[]) => setLines((prev) => [...prev, ...more]), []);

  if (channel === "voice") {
    return (
      <ConversationProvider>
        <VoiceLive
          session={session}
          onEnded={onEnded}
          lines={lines}
          addLines={addLines}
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
      session={session}
      onEnded={onEnded}
      interviewer={({ flushCode }) => <TextInterviewer sessionId={session.id} lines={lines} onLines={addLines} flushCode={flushCode} />}
    />
  );
}

function codeContext(code: string) {
  const clipped = code.length > MAX_CODE_CONTEXT ? `${code.slice(0, MAX_CODE_CONTEXT)}\n… (cut)` : code;
  return `<candidate_code>\n${clipped}\n</candidate_code>`;
}

function VoiceLive({
  session,
  onEnded,
  lines,
  addLines,
  onSwitchToText,
}: {
  session: SessionDto;
  onEnded: (s: SessionDto) => void;
  lines: TranscriptEntry[];
  addLines: (lines: TranscriptEntry[]) => void;
  onSwitchToText: () => Promise<void>;
}) {
  const voice = useInterviewVoice(session.id, {
    onLine: (line) => addLines([{ ...line, id: `local-${Date.now()}-${Math.random()}`, t: 0 }]),
  });
  const lastSentCode = useRef<string | null>(null);
  const codeTimer = useRef<number | undefined>(undefined);
  const { sendContext } = voice;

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

  return (
    <Room
      session={session}
      onEnded={onEnded}
      onRun={onRun}
      beforeEnd={voice.stop}
      interviewer={({ code }) => (
        <VoicePanel voice={voice} lines={lines} code={code} watchCode={watchCode} onSwitchToText={onSwitchToText} />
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
}: {
  voice: ReturnType<typeof useInterviewVoice>;
  lines: TranscriptEntry[];
  code: string;
  watchCode: (code: string) => void;
  onSwitchToText: () => Promise<void>;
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
      <TranscriptView lines={lines} />
    </section>
  );
}
