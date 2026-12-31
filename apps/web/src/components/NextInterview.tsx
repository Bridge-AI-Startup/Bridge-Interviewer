import { getMode, totalMinutes, type Language } from "@interviewer/shared";
import { Link } from "react-router";
import { DIFFICULTY_LABELS } from "@/lib/sessions";
import type { Suggestion } from "@/lib/suggest";
import { LanguageSelect } from "./LanguageSelect";
import { Button } from "./ui/button";
import { ErrorText } from "./ui/field";

/** Home's one suggestion. It never names the problem, as a real interview wouldn't. */
export function NextInterview({
  suggestion,
  loading,
  language,
  onLanguage,
  starting,
  error,
  onStart,
}: {
  suggestion: Suggestion | undefined;
  loading: boolean;
  language: Language;
  onLanguage: (language: Language) => void;
  starting: boolean;
  error: string | null;
  onStart: () => void;
}) {
  return (
    <section aria-label="Your next interview" className="panel flex flex-col border-ink/25 p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="label mark-lime">Your next interview</h2>
        <span className="label">{totalMinutes(getMode("coding"))} min</span>
      </div>
      <p className="mt-4 font-display text-[22px] leading-tight">
        {loading ? "Finding one…" : suggestion ? `${DIFFICULTY_LABELS[suggestion.problem.difficulty]} · ${suggestion.topic}` : "Medium coding interview"}
      </p>
      {!loading && (
        <p className="mt-2 text-sm text-ink/70">{suggestion?.reason ?? "We pick a problem you haven't seen."} You see the problem when it starts.</p>
      )}
      <div className="mt-auto pt-5">
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink/60">Language</span>
          <LanguageSelect value={language} onChange={onLanguage} />
        </div>
        <ErrorText className="mt-3">{error}</ErrorText>
        <Button className="mt-3 w-full" onClick={onStart} disabled={starting || loading}>
          {starting ? "Starting…" : "Start interview"}
        </Button>
        <Link to="/problems" className="mt-3 block text-center text-sm text-ink/60 underline underline-offset-2 transition-colors hover:text-ink">
          Choose another problem
        </Link>
      </div>
    </section>
  );
}
