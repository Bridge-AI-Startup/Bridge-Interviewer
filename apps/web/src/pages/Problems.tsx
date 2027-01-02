import type { ProblemSummary, SessionDto } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { AppShell, PageHeader, Spinner } from "@/components/AppShell";
import { LanguageSelect } from "@/components/LanguageSelect";
import { ProblemTable } from "@/components/ProblemTable";
import { ErrorText } from "@/components/ui/field";
import { api, errorMessage } from "@/lib/api";
import { useLanguage, useStartProblem } from "@/lib/start";

/** Every problem, to search, filter and start. Nothing is suggested here: that is Home's job. */
export function ProblemsPage() {
  const [sessions, setSessions] = useState<SessionDto[]>([]);
  const [problems, setProblems] = useState<ProblemSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useLanguage();
  const { start, starting, error: startError } = useStartProblem(language);

  useEffect(() => {
    api.problems().then(setProblems, (err) => setError(errorMessage(err, "Couldn't load the problems.")));
    // Without these the list still works; it only loses what you've done on each.
    api.listSessions().then(setSessions, () => {});
  }, []);

  return (
    <AppShell>
      <PageHeader title="Problems" sub={problems ? `${problems.length.toLocaleString()} to choose from. Start any one.` : undefined}>
        <LanguageSelect value={language} onChange={setLanguage} />
      </PageHeader>
      <ErrorText className="mb-3">{error ?? startError}</ErrorText>
      {problems ? (
        <ProblemTable problems={problems} sessions={sessions} language={language} starting={starting} onStart={start} />
      ) : (
        !error && <Spinner />
      )}
    </AppShell>
  );
}
