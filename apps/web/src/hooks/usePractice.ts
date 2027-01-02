import type { CreateSessionRequest, ProblemSummary, SessionDto } from "@interviewer/shared";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { languageFor } from "@/lib/sessions";
import { useLanguage } from "@/lib/start";
import { suggest } from "@/lib/suggest";

/** What Home and Problems both need: the problems, past interviews, what to do next, and starting an interview. */
export function usePractice() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [sessions, setSessions] = useState<SessionDto[] | null>(null);
  const [problems, setProblems] = useState<ProblemSummary[] | null>(null);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [problemsError, setProblemsError] = useState<string | null>(null);
  // The language from account setup, unless another was picked on the Problems page. Home has no picker.
  const [language, setLanguage] = useLanguage();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  useEffect(() => {
    api.listSessions().then(setSessions, (err) => setSessionsError(errorMessage(err, "Couldn't load your interviews.")));
    api.problems().then(setProblems, (err) => setProblemsError(errorMessage(err, "Couldn't load the problems.")));
  }, []);

  const timeline = profile?.timeline;
  // Null until both are here: suggesting without the past interviews would treat everyone as new.
  const suggestions = useMemo(() => (problems && sessions ? suggest(problems, sessions, { language, timeline }) : null), [problems, sessions, language, timeline]);

  /** Starts a coding interview on a problem, or on a medium one the server picks. */
  async function start(problem?: ProblemSummary) {
    const request: CreateSessionRequest = problem
      ? { mode: "coding", difficulty: problem.difficulty, problemId: problem.id, language: languageFor(problem, language) }
      : { mode: "coding", difficulty: "medium", language };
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

  return { sessions, problems, sessionsError, problemsError, suggestions, language, setLanguage, starting, startError, start };
}
