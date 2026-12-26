import { useConversation } from "@elevenlabs/react";
import { SYSTEM_NOTE_PREFIX, type TranscriptLine } from "@interviewer/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";

export type VoiceStatus = "idle" | "connecting" | "live" | "reconnecting" | "failed" | "ended";

const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 15000];
const FLUSH_MS = 3000;
const SPEAKING_SCORE = 0.5;

type ClientTools = Record<string, (params: Record<string, unknown>) => Promise<string>>;

/**
 * The live voice conversation, ported from old Bridge's
 * ProctoringCompanionNotch: server-minted tokens, transcript buffering,
 * reconnect with backoff that resumes from the transcript, and private notes
 * sent as user messages with a prefix that is never shown or stored.
 * Must be used inside <ConversationProvider>.
 */
export function useInterviewVoice(
  sessionId: string,
  {
    onLine,
    clientTools = {},
    onSpeechStart,
  }: {
    onLine: (line: Pick<TranscriptLine, "speaker" | "text">) => void;
    clientTools?: ClientTools;
    /** The candidate has just started to speak: the moment to make sure the interviewer's picture is current. */
    onSpeechStart?: () => void;
  },
) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const stopped = useRef(false);
  const attempts = useRef(0);
  const buffer = useRef<Pick<TranscriptLine, "speaker" | "text">[]>([]);
  const retryTimer = useRef<number | undefined>(undefined);
  const pendingContext = useRef<string | null>(null);
  const toolsRef = useRef(clientTools);
  const onLineRef = useRef(onLine);
  const onSpeechStartRef = useRef(onSpeechStart);
  const speaking = useRef(false);
  useEffect(() => {
    toolsRef.current = clientTools;
    onLineRef.current = onLine;
    onSpeechStartRef.current = onSpeechStart;
  });

  const flush = useCallback(async () => {
    if (buffer.current.length === 0) return;
    const lines = buffer.current.splice(0, 30);
    try {
      await api.addTranscript(sessionId, lines);
    } catch {
      buffer.current.unshift(...lines); // Keep them for the next try.
    }
  }, [sessionId]);

  useEffect(() => {
    const id = window.setInterval(() => void flush(), FLUSH_MS);
    return () => window.clearInterval(id);
  }, [flush]);

  // Declared before use by the callbacks below through a ref.
  const connectRef = useRef<(resume: boolean) => Promise<void>>(async () => undefined);

  const conversation = useConversation({
    onConnect: () => {
      attempts.current = 0;
      setStatus("live");
      setError(null);
      if (pendingContext.current) {
        conversation.sendContextualUpdate(pendingContext.current);
        pendingContext.current = null;
      }
    },
    onMessage: ({ message, role }) => {
      const text = message?.trim();
      if (!text || text.startsWith(SYSTEM_NOTE_PREFIX)) return;
      const line = { speaker: role === "agent" ? ("interviewer" as const) : ("candidate" as const), text };
      buffer.current.push(line);
      onLineRef.current(line);
    },
    // A score from the microphone, many times a second. Rising past the
    // middle means the candidate started speaking.
    onVadScore: ({ vadScore }) => {
      const now = vadScore > SPEAKING_SCORE;
      if (now && !speaking.current) onSpeechStartRef.current?.();
      speaking.current = now;
    },
    onDisconnect: (details) => {
      if (stopped.current || details.reason === "user") return;
      scheduleReconnect();
    },
    onError: (message) => setError(message),
  });

  const scheduleReconnect = () => {
    const delay = RECONNECT_DELAYS_MS[attempts.current];
    if (delay === undefined) {
      setStatus("failed");
      setError("We couldn't reconnect the voice call. You can retry or switch to text.");
      return;
    }
    attempts.current++;
    setStatus("reconnecting");
    window.clearTimeout(retryTimer.current);
    retryTimer.current = window.setTimeout(() => void connectRef.current(true), delay);
  };

  const connect = async (resume: boolean) => {
    stopped.current = false;
    setStatus(resume ? "reconnecting" : "connecting");
    try {
      await flush();
      const session = await api.voiceToken(sessionId, resume);
      pendingContext.current = session.context;
      const tools = Object.fromEntries(
        Object.entries(toolsRef.current).map(([name]) => [name, (params: Record<string, unknown>) => toolsRef.current[name]!(params)]),
      );
      conversation.startSession({
        conversationToken: session.token,
        connectionType: "webrtc",
        overrides: { agent: { prompt: { prompt: session.prompt } } },
        // The agent's first message is "{{opening_line}}" (setup-voice.ts).
        dynamicVariables: { opening_line: session.firstMessage },
        clientTools: tools,
        ...(session.extraBody ? { customLlmExtraBody: session.extraBody } : {}),
      });
    } catch (err) {
      setError(errorMessage(err, "Couldn't connect the voice call."));
      if (resume) scheduleReconnect();
      else setStatus("failed");
    }
  };
  useEffect(() => {
    connectRef.current = connect;
  });

  const stop = useCallback(async () => {
    stopped.current = true;
    window.clearTimeout(retryTimer.current);
    try {
      conversation.endSession();
    } catch {
      // Not connected.
    }
    setStatus("ended");
    await flush();
  }, [conversation, flush]);

  useEffect(() => {
    stopped.current = false;
    return () => {
      stopped.current = true;
      window.clearTimeout(retryTimer.current);
    };
  }, []);

  /** Silent context about the candidate's screen. Returns false when the call isn't live; the text is then sent on connect. */
  const sendContext = useCallback(
    (text: string) => {
      if (status === "live") {
        conversation.sendContextualUpdate(text);
        return true;
      }
      pendingContext.current = text;
      return false;
    },
    [conversation, status],
  );

  /** A private instruction from the interview system, spoken in the agent's own words. */
  const sendNote = useCallback(
    (text: string) => {
      if (status !== "live") return false;
      conversation.sendUserMessage(`${SYSTEM_NOTE_PREFIX} ${text}`);
      return true;
    },
    [conversation, status],
  );

  return {
    status,
    error,
    connect: () => connect(false),
    retry: () => {
      attempts.current = 0;
      return connect(true);
    },
    stop,
    sendContext,
    sendNote,
    isSpeaking: conversation.isSpeaking,
    isMuted: conversation.isMuted,
    setMuted: conversation.setMuted,
  };
}
