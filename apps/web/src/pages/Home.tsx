import { totalMinutes, type ProblemSummary, type SessionDto } from "@interviewer/shared";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Progress } from "@/components/Progress";
import { SessionList } from "@/components/SessionList";
import { Suggestions } from "@/components/Suggestions";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession, overallScore, progressByArea } from "@/lib/sessions";
import { LIVE_MODE, useLanguage, useStartProblem } from "@/lib/start";
import { upNext } from "@/lib/upNext";

const RECENT = 5;
const SUGGESTED = 3;

/** Home: what to do next, how it has been going, and the last few interviews. Browsing is on the Problems page. */
export function HomePage() {
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [problems, setProblems] = useState<ProblemSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [language] = useLanguage();
  const [round, setRound] = useState(0);
  const { start, starting, error: startError } = useStartProblem(language);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) => setError(errorMessage(err, "Couldn't load your interviews.")));
    api.problems().then(setProblems, () => setProblems([]));
  }, []);

  const mode = LIVE_MODE;
  const all = useMemo(() => sessions ?? [], [sessions]);
  const begun = all.filter((s) => s.status !== "created");
  // One thing to pick back up: an interview under way, or the newest one set up and never started.
  const unfinished = all.find((s) => s.status === "in-progress") ?? (all[0]?.status === "created" ? all[0] : null);
  // Wait for both lists, so the suggestions don't change under someone once their history arrives.
  const suggested = useMemo(
    () => (problems && sessions ? upNext({ problems, sessions, language, count: SUGGESTED, round }) : null),
    [problems, sessions, language, round],
  );

  return (
    <AppShell>
      <PageHeader title="Your next interview" sub="Picked for you. Start the first, or take one of the others.">
        {problems && problems.length > SUGGESTED && (
          <Button variant="outline" aria-label="Refresh problems" onClick={() => setRound(round + 1)}>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v3h-3" />
            </svg>
            Refresh<span className="max-sm:hidden"> problems</span>
          </Button>
        )}
      </PageHeader>

      {unfinished && (
        <Link
          to={`/interviews/${unfinished.id}`}
          className="panel mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm transition-colors hover:border-ink/40"
        >
          <span className={unfinished.status === "in-progress" ? "chip chip-pulse text-amber-700" : "chip chip-hollow text-ink/50"}>
            {unfinished.status === "in-progress" ? "In progress" : "Waiting for you"}
          </span>
          <span className="font-medium">
            {unfinished.status === "in-progress"
              ? `You left an interview running${unfinished.problemTitle ? `: ${unfinished.problemTitle}` : ""}.`
              : "You picked an interview and haven't started it yet."}
          </span>
          <span className="capitalize text-ink/55">{describeSession(unfinished)}</span>
          <span className="ml-auto font-medium text-ink">{unfinished.status === "in-progress" ? "Go back in →" : "Continue →"}</span>
        </Link>
      )}

      {mode && suggested && suggested.length > 0 && (
        <Suggestions problems={suggested} minutes={totalMinutes(mode)} language={language} starting={starting} onStart={start} />
      )}
      {suggested?.length === 0 && <p className="panel px-5 py-6 text-sm text-ink/60">No problems are loaded yet.</p>}
      <ErrorText className="mt-3">{startError}</ErrorText>
      {problems && problems.length > 0 && (
        <p className="mt-4 text-right text-sm">
          <Link to="/problems" className="font-medium underline underline-offset-4 transition-colors hover:text-black">
            Browse all {problems.length.toLocaleString()} problems →
          </Link>
        </p>
      )}

      {mode && (
        <div className="mt-10">
          <Progress areas={progressByArea(all, mode.id)} interviews={all.filter((s) => s.mode === mode.id && overallScore(s) !== null).length} />
        </div>
      )}

      <div className="mb-3 mt-10 flex items-baseline justify-between">
        <h2 className="font-sans text-[15px] font-semibold tracking-normal">Recent interviews</h2>
        {all.length > 0 && (
          <Link to="/history" className="text-sm text-ink/60 transition-colors hover:text-ink">
            See all {all.length} →
          </Link>
        )}
      </div>
      {error ? (
        <ErrorText>{error}</ErrorText>
      ) : sessions ? (
        <SessionList
          sessions={begun.slice(0, RECENT)}
          empty={all.length === 0 ? "No interviews yet. Start one above." : "None started yet. Your finished interviews show up here."}
        />
      ) : null}
    </AppShell>
  );
}
