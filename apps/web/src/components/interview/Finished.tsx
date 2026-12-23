import { getMode, type EventDto, type ScoreEntry, type SessionDto } from "@interviewer/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { TestResults } from "@/components/room/TestResults";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession } from "@/lib/sessions";
import { cn, mmss } from "@/lib/utils";

const POLL_MS = 3000;

export function Finished({ session, onChange }: { session: SessionDto; onChange: (s: SessionDto) => void }) {
  const [events, setEvents] = useState<EventDto[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const navigate = useNavigate();
  const waiting = session.report.status === "generating" || session.report.status === "not-started" || session.recording.status === "processing" || session.recording.status === "recording";
  const started = session.status !== "abandoned";

  // Wait for the report and the recording to finish processing.
  useEffect(() => {
    if (!waiting || !started) return;
    const id = window.setTimeout(() => api.getSession(session.id).then(onChange, () => undefined), POLL_MS);
    return () => window.clearTimeout(id);
  }, [onChange, session, started, waiting]);

  useEffect(() => {
    if (!started) return;
    api.events(session.id).then(setEvents, () => undefined);
  }, [session.id, started]);

  const recordingReady = session.recording.status === "ready";
  useEffect(() => {
    if (recordingReady) api.recordingLink(session.id).then(setVideoUrl, () => setVideoUrl(null));
  }, [recordingReady, session.id]);

  /** Jumps to a moment: in the video when there is one, and always in the timeline. */
  const seek = useCallback(
    (eventId: string, t: number) => {
      setActive(eventId);
      document.getElementById(`event-${eventId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      const player = video.current;
      if (player && session.recording.offsetMs !== null) {
        player.currentTime = Math.max(0, (t - session.recording.offsetMs) / 1000);
        void player.play().catch(() => undefined);
        player.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    },
    [session.recording.offsetMs],
  );

  const remove = async () => {
    if (!window.confirm("Delete this interview, its report and its recording? This can't be undone.")) return;
    try {
      await api.deleteSession(session.id);
      navigate("/practice");
    } catch (err) {
      setError(errorMessage(err, "Couldn't delete the interview."));
    }
  };

  const retry = async () => {
    setError(null);
    try {
      onChange(await api.retryReport(session.id));
    } catch (err) {
      setError(errorMessage(err, "Couldn't retry the report."));
    }
  };

  const mode = getMode(session.mode);
  const report = session.report.data;

  return (
    <div className="rise mt-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[clamp(30px,4vw,44px)] capitalize leading-[1.08] tracking-[-.02em]">{describeSession(session)}</h1>
          <p className="mt-2 text-[15px] text-ink/60">
            {!started ? "This interview was never started." : `${session.problemTitle} · ${session.endedAt ? new Date(session.endedAt).toLocaleString() : ""}`}
            {session.endReason === "time" && " · ended when time ran out"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/practice">
            <Button variant="outline">Practice again</Button>
          </Link>
          <Button variant="ghost" onClick={() => void remove()}>
            Delete
          </Button>
        </div>
      </div>
      {error && <ErrorText>{error}</ErrorText>}

      {started && (
        <div className="frame">
        <Card className="space-y-5 p-7" data-testid="report">
          <h2 className="label">Feedback</h2>
          {session.report.status === "ready" && report ? (
            <>
              {report.summary && <p className="max-w-3xl font-display text-[19px] font-medium leading-[1.4] tracking-[-.01em]">{report.summary}</p>}
              <div className="grid gap-x-10 md:grid-cols-2">
                {report.scores.map((score) => (
                  <ScoreCard key={score.rubricId} score={score} name={mode.rubric.find((r) => r.id === score.rubricId)?.name ?? score.rubricId} onSeek={seek} />
                ))}
              </div>
              {report.practiceNext.length > 0 && (
                <div>
                  <h3 className="label mb-3">What to practice next</h3>
                  <ol className="list-decimal space-y-1.5 pl-5 text-[15px] marker:font-mono marker:text-xs marker:text-accent">
                    {report.practiceNext.map((item, i) => (
                      <li key={i}>
                        <span className="font-medium text-accent">{item.title}.</span> <span className="text-ink/60">{item.why}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </>
          ) : session.report.status === "failed" ? (
            <div className="space-y-2">
              <ErrorText>{session.report.error ?? "The report failed."}</ErrorText>
              <Button size="sm" onClick={() => void retry()}>
                Try again
              </Button>
            </div>
          ) : (
            <p className="chip chip-pulse text-accent" role="status">
              Writing your feedback. This usually takes under a minute…
            </p>
          )}
        </Card>
        </div>
      )}

      {started && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="label">Replay</h2>
            {videoUrl ? (
              <video ref={video} src={videoUrl} controls preload="metadata" className="w-full rounded-[10px] bg-black" data-testid="replay" />
            ) : (
              <p className="text-sm text-ink/60">
                {session.recording.status === "processing" || session.recording.status === "recording"
                  ? "Processing the recording…"
                  : session.recording.status === "deleted"
                    ? "The recording was deleted after 30 days. The timeline is still here."
                    : session.recording.status === "failed"
                      ? "The recording couldn't be processed. The timeline is still here."
                      : "This interview wasn't recorded. Cited moments jump to the timeline."}
              </p>
            )}
            {session.latestRun && <TestResults run={session.latestRun} />}
          </Card>
          <Card className="space-y-3">
            <h2 className="label">Timeline</h2>
            <Timeline events={events} active={active} onSeek={seek} />
          </Card>
        </div>
      )}
    </div>
  );
}

function ScoreCard({ score, name, onSeek }: { score: ScoreEntry; name: string; onSeek: (id: string, t: number) => void }) {
  return (
    <div className="hairline border-t py-4" data-testid={`score-${score.rubricId}`}>
      <div className="flex items-center justify-between">
        <h3 className="font-sans text-[9px] font-semibold uppercase tracking-[1.2px] text-ink/55">{name}</h3>
        <span className={cn("font-mono text-[13px] font-bold", score.score === null ? "text-[11px] font-normal text-ink/45" : score.score >= 4 ? "text-pass" : score.score === 3 ? "text-amber-700" : "text-red-600")}>
          {score.score === null ? "Not enough evidence" : `${score.score}/5`}
        </span>
      </div>
      <p className="mt-1.5 text-sm font-medium leading-[1.4] text-neutral-900">{score.summary}</p>
      {score.citations.length > 0 && (
        <ul className="mt-2 space-y-1">
          {score.citations.map((c, i) => (
            <li key={i}>
              <button type="button" className="cursor-pointer text-left text-[12.5px] text-ink/60 transition-colors hover:text-ink" onClick={() => onSeek(c.eventId, c.t)}>
                <span className="mr-1 font-mono text-[11px] text-accent">{mmss(c.t)}</span> “{c.quote}”
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Timeline({ events, active, onSeek }: { events: EventDto[]; active: string | null; onSeek: (id: string, t: number) => void }) {
  const shown = events.filter((e) => e.type !== "note");
  if (shown.length === 0) return <p className="text-sm text-ink/50">Nothing was recorded.</p>;
  return (
    <ol className="max-h-[32rem] space-y-1 overflow-y-auto text-sm" data-testid="timeline">
      {shown.map((e) => {
        const d = e.data as Record<string, unknown>;
        const text =
          e.type === "transcript"
            ? `${d.speaker === "candidate" ? "You" : "Interviewer"}: ${d.text}`
            : e.type === "test-run"
              ? String(d.summary)
              : e.type === "hint"
                ? `Hint ${d.level}${d.by === "candidate" ? " (you asked)" : ""}`
                : e.type === "code-snapshot"
                  ? `Code saved (${String(d.lines)} lines)`
                  : e.type === "part-change"
                    ? `Moved on to part ${Number(d.to) + 1}: ${String(d.title)}`
                    : e.type === "board"
                      ? `Interviewer wrote on the board: ${String(d.text)}`
                      : `Phase: ${String(d.to)}`;
        return (
          <li key={e.id} id={`event-${e.id}`} className={cn("flex items-baseline gap-3 rounded-md px-2 py-1", active === e.id && "bg-accent/[.07] shadow-[inset_2px_0_0_var(--color-accent)]", e.type !== "transcript" && "text-ink/50")}>
            <button type="button" className="shrink-0 cursor-pointer font-mono text-[11px] text-accent" onClick={() => onSeek(e.id, e.t)}>
              {mmss(e.t)}
            </button>
            <span>{text}</span>
          </li>
        );
      })}
    </ol>
  );
}
