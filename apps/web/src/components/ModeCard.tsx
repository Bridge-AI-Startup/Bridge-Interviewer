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
import { Card } from "./ui/card";
import { ErrorText, Label, Select } from "./ui/field";

const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

export function ModeCard({ mode }: { mode: ModeDefinition }) {
  const live = mode.status === "live";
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
    <Card
      aria-label={`${mode.name} interview`}
      className={cn("flex flex-col", !live && "bg-stone-50 text-stone-500 shadow-none")}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <h2 className={cn("text-lg font-semibold", live && "text-stone-900")}>{mode.name}</h2>
        {live ? (
          <span className="text-xs text-stone-500">{totalMinutes(mode)} min</span>
        ) : (
          <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs font-medium text-stone-600">Coming soon</span>
        )}
      </div>
      <p className="mb-5 text-sm">{mode.tagline}</p>

      {live ? (
        <div className="mt-auto space-y-4">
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
          <Button className="w-full" onClick={() => void start()} disabled={starting}>
            {starting ? "Starting…" : `Start ${mode.name.toLowerCase()} interview`}
          </Button>
        </div>
      ) : (
        <p className="mt-auto text-sm">{mode.phases.map((p) => p.name).join(" · ")}</p>
      )}
    </Card>
  );
}
