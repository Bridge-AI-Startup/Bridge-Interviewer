import { getMode } from "@interviewer/shared";
import { Link } from "react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { NextInterview } from "@/components/NextInterview";
import { Progress } from "@/components/Progress";
import { SessionList } from "@/components/SessionList";
import { ErrorText } from "@/components/ui/field";
import { usePractice } from "@/hooks/usePractice";
import { describeSession, overallScore, progressByArea } from "@/lib/sessions";

const RECENT = 5;
const MODE = getMode("coding");

export function HomePage() {
  const { sessions, sessionsError: error, problemsError, suggestions, language, setLanguage, starting, startError, start } = usePractice();
  const all = sessions ?? [];
  const begun = all.filter((s) => s.status !== "created");
  // One thing to pick back up: an interview under way, or the newest one set up and never started.
  const unfinished = all.find((s) => s.status === "in-progress") ?? (all[0]?.status === "created" ? all[0] : null);

  return (
    <AppShell>
      <PageHeader title="Practice an interview" sub="The interviewer talks with you, watches you work and gives feedback afterwards." />

      {unfinished && (
        <Link
          to={`/interviews/${unfinished.id}`}
          className="panel mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm transition-colors hover:border-ink/40"
        >
          <span className={unfinished.status === "in-progress" ? "chip chip-pulse text-amber-700" : "chip chip-hollow text-ink/50"}>
            {unfinished.status === "in-progress" ? "In progress" : "Set up, not started"}
          </span>
          <span className="font-medium capitalize">
            {unfinished.problemTitle ? `${unfinished.problemTitle} · ` : ""}
            {describeSession(unfinished)}
          </span>
          <span className="ml-auto font-medium text-ink">{unfinished.status === "in-progress" ? "Go back in →" : "Continue →"}</span>
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
        <NextInterview
          suggestion={suggestions?.[0]}
          // Without the list or past interviews there is nothing to suggest from: the server picks.
          loading={!suggestions && !error && !problemsError}
          language={language}
          onLanguage={setLanguage}
          starting={starting}
          error={startError}
          onStart={() => void start(suggestions?.[0]?.problem)}
        />
        <Progress areas={progressByArea(all, MODE.id)} interviews={all.filter((s) => s.mode === MODE.id && overallScore(s) !== null).length} />
      </div>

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
