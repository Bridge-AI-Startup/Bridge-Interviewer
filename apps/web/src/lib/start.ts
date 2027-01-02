import { PICKABLE_LANGUAGES as ALL_PICKABLE, MODES, type Language } from "@interviewer/shared";
import { useState } from "react";
import { useAuth } from "./auth";

/** The kind of interview that can be started today. Kinds still being built are not offered. */
export const LIVE_MODE = MODES.find((mode) => mode.status === "live");
/** The languages offered in the page's picker. A problem in SQL or another special one starts in its own. */
export const PICKABLE_LANGUAGES = (LIVE_MODE?.options.languages ?? []).filter((l) => ALL_PICKABLE.includes(l)).sort((a, b) => ALL_PICKABLE.indexOf(a) - ALL_PICKABLE.indexOf(b));

const KEY = "bridge.language";

/**
 * The language someone practises in: the one they gave at account setup, unless they have
 * since picked another on the Problems page. Home has no picker and follows this.
 */
export function useLanguage(): [Language, (language: Language) => void] {
  const { profile } = useAuth();
  const [picked, setLanguage] = useState<Language | undefined>(() => {
    const saved = localStorage.getItem(KEY) as Language | null;
    return saved && PICKABLE_LANGUAGES.includes(saved) ? saved : undefined;
  });
  const fromSetup = PICKABLE_LANGUAGES.find((l) => l === profile?.language);
  const language = picked ?? fromSetup ?? PICKABLE_LANGUAGES[0] ?? "python";
  return [
    language,
    (next) => {
      localStorage.setItem(KEY, next);
      setLanguage(next);
    },
  ];
}
