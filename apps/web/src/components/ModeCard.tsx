import {
  checkSessionOptions,
  LANGUAGE_LABELS,
  totalMinutes,
  type Difficulty,
  type Language,
  type ModeDefinition,
} from "@interviewer/shared";
import { useState } from "react";
import { useNavigate } from "react-router";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { ErrorText, Label, Select } from "./ui/field";

const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

/** Where an interview of one kind is set up and started. Only for modes that can be started. */
export function ModeCard({ mode }: { mode: ModeDefinition }) {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [language, setLanguage] = useState<Language | undefined>(mode.options.languages[0]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    const request = { mode: mode.id, difficulty, ...(language ? { language } : {}) };
    const problem = checkSessionOptions(mode, request);
    if (problem) return setError(problem);
    setStarting(true);
    setError(null);
    try {
      const session = await api.createSession(request);
      navigate(`/interviews/${session.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't start the interview. Try again.");
      setStarting(false);
    }
  }

  return (
    <div className="frame">
      <section aria-label={`${mode.name} interview`} className="panel overflow-hidden">
        <div className="hairline flex h-11 items-center gap-2.5 border-b px-4">
          <span className="size-[7px] rounded-full bg-accent" aria-hidden />
          <h2 className="font-sans text-sm font-semibold tracking-normal">{mode.name}</h2>
          <span className="label ml-auto">{totalMinutes(mode)} min</span>
        </div>
        <div className="grid md:grid-cols-[1.25fr_1fr]">
          <div className="hairline border-b p-6 md:border-b-0 md:border-r">
            <p className="max-w-md font-display text-[26px] font-medium leading-[1.15] tracking-[-.015em]">{mode.tagline}</p>
            <p className="label mt-8">Feedback on</p>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {mode.rubric.map((r) => (
                <li key={r.id} className="chip text-ink/70" title={r.description}>
                  {r.name}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4 p-6">
            <div className={cn("grid gap-3", mode.options.languages.length > 0 && "grid-cols-2")}>
              <div>
                <Label htmlFor={`${mode.id}-difficulty`}>Difficulty</Label>
                <Select
                  id={`${mode.id}-difficulty`}
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                >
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
                  <Select
                    id={`${mode.id}-language`}
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                  >
                    {mode.options.languages.map((l) => (
                      <option key={l} value={l}>
                        {LANGUAGE_LABELS[l]}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
            <ErrorText>{error}</ErrorText>
            <Button className="mt-auto w-full" onClick={() => void start()} disabled={starting}>
              {starting ? "Starting…" : `Start ${mode.name.toLowerCase()} interview`}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
