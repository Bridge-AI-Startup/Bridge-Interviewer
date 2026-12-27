import { LANGUAGE_LABELS, MODES, type CreateSessionRequest, type Language, type ProblemSummary, type SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { AppShell, PageHeader } from "@/components/AppShell";
import { ProblemTable } from "@/components/ProblemTable";
import { Progress } from "@/components/Progress";
import { SessionList } from "@/components/SessionList";
import { StartPanel } from "@/components/StartPanel";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { describeSession, overallScore, progressByArea } from "@/lib/sessions";

const RECENT = 5;
// Only what can be started today. Modes still being built are not advertised.
const LIVE_MODES = MODES.filter((mode) => mode.status === "live");

export function HomePage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [problems, setProblems] = useState<ProblemSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language | undefined>(LIVE_MODES[0]?.options.languages[0]);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) => setError(errorMessage(err, "Couldn't load your interviews.")));
    api.problems().then(setProblems, () => setProblems([]));
  }, []);

  async function start(request: CreateSessionRequest) {
    setStarting(true);
    setStartError(null);
    try {
      const session = await api.createSession(request);
      navigate(`/interviews/${session.id}`);
    } catch (err) {
      setStartError(errorMessage(err, "Couldn't start the interview. Try again."));
      setStarting(false);
    }
  }

  const mode = LIVE_MODES[0];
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
          className="panel mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm transition-colors hover:border-accent/50"
        >
          <span className={unfinished.status === "in-progress" ? "chip chip-pulse text-amber-700" : "chip chip-hollow text-ink/50"}>
            {unfinished.status === "in-progress" ? "In progress" : "Set up, not started"}
          </span>
          <span className="font-medium capitalize">
            {unfinished.problemTitle ? `${unfinished.problemTitle} · ` : ""}
            {describeSession(unfinished)}
          </span>
          <span className="ml-auto text-accent">{unfinished.status === "in-progress" ? "Go back in →" : "Continue →"}</span>
        </Link>
      )}

      {mode && (
        <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
          <StartPanel
            mode={mode}
            language={language}
            onLanguage={setLanguage}
            starting={starting}
            error={startError}
            onStart={(difficulty) => void start({ mode: mode.id, difficulty, ...(language ? { language } : {}) })}
          />
          <Progress areas={progressByArea(all, mode.id)} interviews={all.filter((s) => s.mode === mode.id && overallScore(s) !== null).length} />
        </div>
      )}

      {mode && problems && problems.length > 0 && (
        <div className="mt-10">
          <ProblemTable
            problems={problems}
            sessions={all}
            languageName={language ? LANGUAGE_LABELS[language] : ""}
            starting={starting}
            onStart={(problem) =>
              void start({ mode: mode.id, difficulty: problem.difficulty, problemId: problem.id, ...(language ? { language } : {}) })
            }
          />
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
