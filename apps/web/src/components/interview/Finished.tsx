import { getMode, type EventDto, type ScoreEntry, type SessionDto } from "@interviewer/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { TestResults } from "@/components/room/TestResults";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession, lengthMinutes, meanScore, scoreTone } from "@/lib/sessions";
import { cn, mmss } from "@/lib/utils";
import { Replay } from "./Replay";

const POLL_MS = 3000;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function Finished({ session, onChange }: { session: SessionDto; onChange: (s: SessionDto) => void }) {
  const [events, setEvents] = useState<EventDto[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  /** The moment the replay shows. Null is the end. */
  const [at, setAt] = useState<number | null>(null);
  const replay = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  /** Which part's feedback is showing. Null is the whole interview. */
  const [partShown, setPartShown] = useState<number | null>(null);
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

  // Again once nothing is pending: this page can open before the final code and test run are logged.
  useEffect(() => {
    if (!started) return;
    api.events(session.id).then(setEvents, () => undefined);
  }, [session.id, started, waiting]);

  const recordingReady = session.recording.status === "ready";
  useEffect(() => {
    if (recordingReady) api.recordingLink(session.id).then(setVideoUrl, () => setVideoUrl(null));
  }, [recordingReady, session.id]);

  /** Jumps to a moment: in the replay, the timeline, and the video when there is one. */
  const seek = useCallback(
    (eventId: string, t: number) => {
      setActive(eventId);
      setAt(t);
      showInTimeline(eventId);
      replay.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      const player = video.current;
      if (player && session.recording.offsetMs !== null) {
        player.currentTime = Math.max(0, (t - session.recording.offsetMs) / 1000);
        void player.play().catch(() => undefined);
        player.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    },
    [session.recording.offsetMs],
  );

  /** The replay's slider moved: point the timeline at the last thing that had happened by then. */
  const scrub = (t: number) => {
    setAt(t);
    const last = events.filter((e) => e.type !== "note" && e.t <= t).pop();
    setActive(last?.id ?? null);
    if (last) showInTimeline(last.id);
  };

  const remove = async () => {
    if (!window.confirm("Delete this interview and its report? This can't be undone.")) return;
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
  /** The feedback on screen: the whole interview, or one part of it. */
  const shown = report?.parts?.find((p) => p.index === partShown) ?? report;

  const overall = shown ? meanScore(shown.scores) : null;
  const minutes = lengthMinutes(session);
  const facts = [
    describeSession(session),
    session.endedAt ? dateFormat.format(new Date(session.endedAt)) : null,
    minutes === null ? null : `${minutes} min`,
    session.endReason === "time" ? "ended when time ran out" : null,
  ].filter(Boolean);

  return (
    <div className="mt-4 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[26px] leading-tight tracking-[-.015em]">{session.problemTitle ?? "Interview never started"}</h1>
          <p className="mt-1 text-sm text-ink/60">
            <span className="capitalize">{facts[0]}</span>
            {facts.slice(1).map((fact) => ` · ${fact}`)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/practice">
            <Button size="sm">Practice again</Button>
          </Link>
          <Link to="/problems">
            <Button size="sm" variant="outline">
              Choose a problem
            </Button>
          </Link>
          <Button size="sm" variant="ghost" onClick={() => void remove()}>
            Delete
          </Button>
        </div>
      </div>
      {error && <ErrorText>{error}</ErrorText>}

      {session.report.status === "ready" && report?.parts && (
        <div role="tablist" aria-label="Feedback for" className="flex flex-wrap gap-1.5">
          {[null, ...report.parts.map((p) => p.index)].map((index) => (
            <button
              key={index ?? "all"}
              type="button"
              role="tab"
              aria-selected={index === partShown}
              title={index === null ? "The whole interview" : report.parts!.find((p) => p.index === index)!.title}
              onClick={() => setPartShown(index)}
              className={cn(
                "cursor-pointer rounded-full border px-3 py-1 font-label text-[11px] uppercase tracking-[.42px] transition-colors",
                index === partShown ? "border-ink bg-ink text-white" : "border-black/15 text-ink/60 hover:border-ink hover:text-ink",
              )}
            >
              {index === null ? "Combined" : `Part ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      {started && session.report.status === "ready" && shown && (
        <nav aria-label="Scores" className="panel grid grid-cols-2 divide-x divide-y divide-black/[.06] overflow-hidden sm:grid-cols-4 lg:grid-cols-7 lg:divide-y-0">
          <div className="p-4">
            <p className="label">Overall</p>
            <p className="mt-1 font-mono text-xs text-ink/50">
              {overall === null ? (
                <span title="Not enough evidence to score">No score</span>
              ) : (
                <>
                  <b className={cn("text-xl", scoreTone(overall))}>{overall.toFixed(1)}</b>/5
                </>
              )}
            </p>
          </div>
          {shown.scores.map((score) => (
            <a key={score.rubricId} href={`#score-${score.rubricId}`} className="block p-4 transition-colors hover:bg-black/[.02]">
              <p className="label truncate">{mode.rubric.find((r) => r.id === score.rubricId)?.name ?? score.rubricId}</p>
              <p className="mt-1 font-mono text-xs text-ink/50">
                {score.score === null ? (
                  <span className="text-ink/35" title="Not enough evidence to score">
                    —
                  </span>
                ) : (
                  <>
                    <b className={cn("text-xl", scoreTone(score.score))}>{score.score}</b>/5
                  </>
                )}
              </p>
            </a>
          ))}
        </nav>
      )}

      {started && (
        <Card className="space-y-6 p-6" data-testid="report">
          {session.report.status === "ready" && report && shown ? (
            <>
              <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[1.4fr_1fr]">
                <div>
                  <h2 className="label mb-2">{shown === report ? "Feedback" : `Part ${partShown! + 1}: ${report.parts!.find((p) => p.index === partShown)!.title}`}</h2>
                  {shown.summary && <p className="text-[15px] leading-relaxed">{shown.summary}</p>}
                </div>
                {shown === report && report.practiceNext.length > 0 && (
                  <div>
                    <h2 className="label mb-2">What to practice next</h2>
                    <ol className="list-decimal space-y-2 pl-5 text-sm marker:font-mono marker:text-xs marker:text-ink/50">
                      {report.practiceNext.map((item, i) => (
                        <li key={i}>
                          <span className="font-medium">{item.title}.</span> <span className="text-ink/60">{item.why}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
              <div>
                <h2 className="label mb-1">By area</h2>
                <div className="grid gap-x-10 md:grid-cols-2">
                  {shown.scores.map((score) => (
                    <ScoreCard key={score.rubricId} score={score} name={mode.rubric.find((r) => r.id === score.rubricId)?.name ?? score.rubricId} onSeek={seek} />
                  ))}
                </div>
              </div>
            </>
          ) : session.report.status === "failed" ? (
            <div className="space-y-2">
              <h2 className="label">Feedback</h2>
              <ErrorText>{session.report.error ?? "The report failed."}</ErrorText>
              <Button size="sm" onClick={() => void retry()}>
                Try again
              </Button>
            </div>
          ) : (
            <p className="chip chip-pulse chip-lime" role="status">
              Writing your feedback. This usually takes under a minute…
            </p>
          )}
        </Card>
      )}

      {started && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="label">Replay</h2>
            {videoUrl && <video ref={video} src={videoUrl} controls preload="metadata" className="w-full rounded-[10px] bg-black" data-testid="recording" />}
            {!videoUrl && (session.recording.status === "processing" || session.recording.status === "recording") && <p className="text-sm text-ink/60">Processing the recording…</p>}
            {session.language && events.length > 0 && (
              <div ref={replay}>
                <Replay events={events} language={session.language} at={at} onMove={scrub} />
              </div>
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

/** Centres a row in the timeline without moving the page. */
function showInTimeline(eventId: string) {
  const row = document.getElementById(`event-${eventId}`);
  const list = row?.parentElement;
  if (!row || !list) return;
  const offset = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
  list.scrollTop += offset - (list.clientHeight - row.clientHeight) / 2;
}

function ScoreCard({ score, name, onSeek }: { score: ScoreEntry; name: string; onSeek: (id: string, t: number) => void }) {
  return (
    <div id={`score-${score.rubricId}`} className="hairline scroll-mt-20 border-b py-4" data-testid={`score-${score.rubricId}`}>
      <div className="flex items-center justify-between">
        <h3 className="font-sans text-sm font-semibold tracking-normal">{name}</h3>
        <span className={cn("font-mono text-[13px] font-bold", score.score === null ? "text-[11px] font-normal text-ink/45" : scoreTone(score.score))}>
          {score.score === null ? "Not enough evidence" : `${score.score}/5`}
        </span>
      </div>
      <p className="mt-1.5 text-sm leading-[1.5] text-ink/75">{score.summary}</p>
      {score.citations.length > 0 && (
        <ul className="mt-2 space-y-1">
          {score.citations.map((c, i) => (
            <li key={i}>
              <button type="button" className="cursor-pointer text-left text-[12.5px] text-ink/60 transition-colors hover:text-ink" onClick={() => onSeek(c.eventId, c.t)}>
                <span className="mark-lime mr-1 font-mono text-[11px]">{mmss(c.t)}</span> “{c.quote}”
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
                    : e.type === "section"
                      ? `Part ${Number(d.part) + 1} ${String(d.section)}: ${d.status === "partial" ? "partly covered" : d.status === "incomplete" ? "left incomplete" : "covered"}`
                      : e.type === "board"
                        ? `Interviewer wrote on the board: ${String(d.text)}`
                        : `Phase: ${String(d.to)}`;
        return (
          <li key={e.id} id={`event-${e.id}`} aria-current={active === e.id || undefined} className={cn("flex items-baseline gap-3 rounded-md px-2 py-1", active === e.id && "bg-accent", e.type !== "transcript" && "text-ink/50")}>
            <button type="button" className="shrink-0 cursor-pointer font-mono text-[11px] text-ink underline decoration-ink/30 underline-offset-2 hover:decoration-ink" onClick={() => onSeek(e.id, e.t)}>
              {mmss(e.t)}
            </button>
            <span>{text}</span>
          </li>
        );
      })}
    </ol>
  );
}
