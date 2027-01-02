import { GENERAL_LANGUAGES, MODES, type Language, type ProblemSummary } from "@interviewer/shared";
import { useState } from "react";
import { useNavigate } from "react-router";
import { api, errorMessage } from "./api";
import { useAuth } from "./auth";
import { languageFor } from "./sessions";

/** The kind of interview that can be started today. Kinds still being built are not offered. */
export const LIVE_MODE = MODES.find((mode) => mode.status === "live");
/** The languages offered in the page's picker. A problem in SQL or another special one starts in its own. */
export const PICKABLE_LANGUAGES = (LIVE_MODE?.options.languages ?? []).filter((l) => GENERAL_LANGUAGES.includes(l));

const KEY = "bridge.language";

/**
 * The language someone practises in: the one they gave at account setup, unless they have
 * since picked another on the Problems page. Home has no picker and follows this.
 */
export function useLanguage(): [Language | undefined, (language: Language) => void] {
  const { profile } = useAuth();
  const [picked, setLanguage] = useState<Language | undefined>(() => {
    const saved = localStorage.getItem(KEY) as Language | null;
    return saved && PICKABLE_LANGUAGES.includes(saved) ? saved : undefined;
  });
  const fromSetup = PICKABLE_LANGUAGES.find((l) => l === profile?.language);
  const language = picked ?? fromSetup ?? PICKABLE_LANGUAGES[0];
  return [
    language,
    (next) => {
      localStorage.setItem(KEY, next);
      setLanguage(next);
    },
  ];
}

/** Starts an interview on one problem and goes to its room. */
export function useStartProblem(language: Language | undefined) {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(problem: ProblemSummary) {
    if (!LIVE_MODE) return;
    setStarting(true);
    setError(null);
    try {
      const session = await api.createSession({
        mode: LIVE_MODE.id,
        difficulty: problem.difficulty,
        problemId: problem.id,
        language: languageFor(problem, language),
      });
      navigate(`/interviews/${session.id}`);
    } catch (err) {
      setError(errorMessage(err, "Couldn't start the interview. Try again."));
      setStarting(false);
    }
  }
  return { start: (problem: ProblemSummary) => void start(problem), starting, error };
}
