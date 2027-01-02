import { LANGUAGE_LABELS, type Language, type ProblemSummary } from "@interviewer/shared";
import { DIFFICULTY_LABELS, DIFFICULTY_TONE, languageFor } from "@/lib/sessions";
import { ProblemArt } from "./ProblemArt";
import { Button } from "./ui/button";

/**
 * The suggested problems, in the order given. The first is the one to start: a dark card with
 * its picture, like the cards on the landing page. The others are quieter rows beside it.
 */
export function Suggestions({
  problems,
  minutes,
  language,
  starting,
  onStart,
}: {
  problems: ProblemSummary[];
  minutes: number;
  language: Language | undefined;
  starting: boolean;
  onStart: (problem: ProblemSummary) => void;
}) {
  const [lead, ...rest] = problems;
  if (!lead) return null;
  const only = (problem: ProblemSummary) => {
    const inLanguage = languageFor(problem, language);
    return inLanguage === language ? null : `${LANGUAGE_LABELS[inLanguage]} only`;
  };
  const parts = (problem: ProblemSummary) =>
    problem.followUps.length === 0 ? null : `${problem.followUps.length} follow-up${problem.followUps.length === 1 ? "" : "s"}`;

  return (
    <section aria-label="Suggested for you" className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <article className="flex min-w-0 flex-col gap-6 overflow-hidden rounded-[14px] bg-[#1f1f1c] p-6 text-white sm:flex-row sm:items-stretch sm:p-8">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="font-label text-[11px] uppercase tracking-[.6px] text-white/55">
            <span className="mr-2 rounded-full bg-accent px-2 py-0.5 text-ink">Start here</span>
            {DIFFICULTY_LABELS[lead.difficulty]} · {minutes} min
          </p>
          <h2 className="mt-5 text-balance text-[30px] leading-[1.12] tracking-[-.02em] sm:text-[34px]">{lead.title}</h2>
          <p className="mt-3 text-sm text-white/65">{lead.topics.slice(0, 3).join(" · ")}</p>
          <p className="mt-1 text-[13px] text-white/45">{[parts(lead), only(lead)].filter(Boolean).join(" · ")}</p>
          <div className="mt-auto pt-7">
            <Button
              className="bg-accent text-ink hover:bg-accent"
              disabled={starting}
              aria-label={`Start: ${lead.title}`}
              onClick={() => onStart(lead)}
            >
              Start interview
            </Button>
          </div>
        </div>
        <ProblemArt problem={lead} className="w-full max-w-[300px] shrink-0 self-center [--bg:#1f1f1c] sm:w-[40%]" />
      </article>

      <div className="grid gap-4">
        {rest.map((problem) => (
          <article key={problem.id} className="panel flex min-w-0 items-center gap-4 p-4">
            <ProblemArt problem={problem} className="w-[104px] shrink-0 rounded-[10px] bg-stone-50 p-2.5 text-ink [--bg:#f7f7f4] max-sm:hidden" />
            <div className="min-w-0 flex-1">
              <p className="label">
                <span className={DIFFICULTY_TONE[problem.difficulty]}>{DIFFICULTY_LABELS[problem.difficulty]}</span> · {minutes} min
              </p>
              <h2 className="mt-1.5 text-[18px] leading-snug tracking-[-.01em]">{problem.title}</h2>
              <p className="mt-1 truncate text-[13px] text-ink/55">
                {[problem.topics.slice(0, 2).join(" · "), only(problem)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <Button variant="outline" size="sm" disabled={starting} aria-label={`Start: ${problem.title}`} onClick={() => onStart(problem)}>
              Start
            </Button>
          </article>
        ))}
      </div>
    </section>
  );
}
