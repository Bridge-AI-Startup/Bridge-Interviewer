import type { TranscriptEntry } from "@interviewer/shared";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { TranscriptView } from "./TranscriptView";

export function TextInterviewer({
  sessionId,
  lines,
  onLines,
  flushCode,
  over,
  extras,
}: {
  sessionId: string;
  lines: TranscriptEntry[];
  onLines: (lines: TranscriptEntry[]) => void;
  flushCode: () => Promise<void>;
  /** The interview has ended and the feedback is about to open. */
  over: boolean;
  extras?: React.ReactNode;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError(null);
    try {
      await flushCode();
      onLines(await api.sendMessage(sessionId, value));
      setText("");
    } catch (err) {
      setError(errorMessage(err, "Couldn't send that."));
    } finally {
      setSending(false);
    }
  };

  return (
    <section aria-label="Interviewer" className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="label">Interviewer</h2>
        {extras}
      </div>
      <div data-transcript-scroll className="min-h-0 flex-1 overflow-y-auto">
        <TranscriptView lines={lines} pending={over ? "Interview over. Opening your feedback…" : sending ? "Interviewer is typing…" : null} />
      </div>
      {error && !over && <ErrorText>{error}</ErrorText>}
      <form onSubmit={(e) => void send(e)} className="flex gap-2">
        <textarea
          aria-label="Message to the interviewer"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder="Explain your thinking…"
          className="flex-1 resize-none rounded-[10px] border border-black/12 bg-white px-3 py-2 text-sm transition-colors placeholder:text-ink/35 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/15"
        />
        <Button type="submit" disabled={sending || over || !text.trim()}>
          Send
        </Button>
      </form>
    </section>
  );
}
