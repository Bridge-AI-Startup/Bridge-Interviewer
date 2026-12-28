import {
  checkSessionOptions,
  GENERAL_LANGUAGES,
  LANGUAGE_LABELS,
  totalMinutes,
  type Difficulty,
  type Language,
  type ModeDefinition,
} from "@interviewer/shared";
import { useState } from "react";
import { DIFFICULTY_LABELS } from "@/lib/sessions";
import { Button } from "./ui/button";
import { ErrorText, Label, Select } from "./ui/field";

/**
 * Where an interview of one kind is set up and started, on a problem the server picks.
 * The language is the page's: the problem list starts its interviews in it too.
 */
export function StartPanel({
  mode,
  language,
  onLanguage,
  starting,
  error,
  onStart,
}: {
  mode: ModeDefinition;
  language: Language | undefined;
  onLanguage: (language: Language) => void;
  starting: boolean;
  error: string | null;
  onStart: (difficulty: Difficulty) => void;
}) {
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [problem, setProblem] = useState<string | null>(null);

  function start() {
    const wrong = checkSessionOptions(mode, { mode: mode.id, difficulty, ...(language ? { language } : {}) });
    setProblem(wrong);
    if (!wrong) onStart(difficulty);
  }

  return (
    <section aria-label={`${mode.name} interview`} className="panel flex flex-col p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-sans text-[15px] font-semibold tracking-normal">{mode.name} interview</h2>
        <span className="label">{totalMinutes(mode)} min</span>
      </div>
      <p className="mt-1 text-sm text-ink/60">{mode.tagline}</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={`${mode.id}-difficulty`}>Difficulty</Label>
          <Select id={`${mode.id}-difficulty`} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
            {mode.options.difficulties.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </Select>
        </div>
        {mode.options.languages.length > 0 && (
          <div>
            <Label htmlFor={`${mode.id}-language`}>Language</Label>
            <Select id={`${mode.id}-language`} value={language} onChange={(e) => onLanguage(e.target.value as Language)}>
              {mode.options.languages.filter((l) => GENERAL_LANGUAGES.includes(l)).map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABELS[l]}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>
      <ErrorText className="mt-3">{problem ?? error}</ErrorText>
      <Button className="mt-5 w-full" onClick={start} disabled={starting}>
        {starting ? "Starting…" : `Start ${mode.name.toLowerCase()} interview`}
      </Button>
      <p className="mt-3 text-center text-xs text-ink/50">We pick a problem you haven't seen. Or choose one below.</p>
    </section>
  );
}
