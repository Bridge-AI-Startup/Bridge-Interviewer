import { APP_NAME, getMode, LANGUAGE_LABELS, totalMinutes, type ScoreEntry } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ScoreCard } from "@/components/interview/ScoreCard";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn, mmss } from "@/lib/utils";

const coding = getMode("coding");
const LANGUAGES = coding.options.languages.map((l) => LANGUAGE_LABELS[l]).join(" or ");

/** An invented interview on the Pair Sum problem, shown with the real report layout. */
const MOMENTS = [
  { id: "m1", t: 72_000, who: "You", text: "So I return the positions of the two numbers, not the numbers themselves?" },
  { id: "m2", t: 220_000, who: "You", text: "I'll check every pair with two loops." },
  { id: "m3", t: 245_000, who: "Interviewer", text: "That works. What happens to it as the list gets long?" },
  { id: "m4", t: 588_000, who: null, text: "Hint 1 (you asked)" },
  { id: "m5", t: 620_000, who: "You", text: "Oh. I can remember where I saw each number in a dictionary." },
  { id: "m6", t: 1_022_000, who: null, text: "Hidden tests: 9 of 10 passed" },
  { id: "m7", t: 1_110_000, who: "You", text: "It breaks when the same number appears twice." },
  { id: "m8", t: 1_275_000, who: null, text: "Hidden tests: 10 of 10 passed" },
  { id: "m9", t: 1_490_000, who: "You", text: "One pass, so linear time, and linear space for the dictionary." },
] as const;

const cite = (id: (typeof MOMENTS)[number]["id"]) => {
  const m = MOMENTS.find((x) => x.id === id)!;
  return { eventId: m.id, t: m.t, quote: m.text };
};

const SCORES: ScoreEntry[] = [
  { rubricId: "understanding", score: 4, summary: "You confirmed what to return before writing any code.", citations: [cite("m1")] },
  { rubricId: "approach", score: 3, summary: "You started with two loops and needed a hint to reach the dictionary.", citations: [cite("m2"), cite("m5")] },
  { rubricId: "testing", score: 2, summary: "You ran the hidden tests before trying a case of your own, so the repeated-number bug showed up late.", citations: [cite("m6"), cite("m7")] },
  { rubricId: "complexity", score: 5, summary: "Your time and space analysis was right the first time.", citations: [cite("m9")] },
];

const STEPS = [
  { title: "Talk first", text: "A short warm-up, then the interviewer reads you the problem and you ask what you need to know." },
  { title: "Code and explain", text: "It follows your code as you type, asks about what you just wrote, and gives a small hint when you are stuck. Solve it and a harder follow-up part comes next." },
  { title: "Read what happened", text: "About a minute after you finish you get a report. Every point links to the moment it is about." },
];

/** Starts a coding interview with default options and opens it. */
function useStart() {
  const { user, failed } = useAuth();
  const navigate = useNavigate();
  const [wanted, setWanted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The guest identity may still be loading when the button is pressed: start once it is ready.
  useEffect(() => {
    if (!wanted || !user) return;
    let cancelled = false;
    api.createSession({ mode: "coding", difficulty: "medium", language: coding.options.languages[0] }).then(
      (session) => !cancelled && navigate(`/interviews/${session.id}`),
      (err) => {
        if (cancelled) return;
        setWanted(false);
        setError(errorMessage(err, "Couldn't start the interview. Try again."));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [wanted, user, navigate]);

  const noIdentity = wanted && failed;
  return {
    starting: wanted && !failed,
    error: noIdentity ? "Couldn't start a session. Check your connection and reload the page." : error,
    start: () => (setError(null), setWanted(true)),
  };
}

type Start = ReturnType<typeof useStart>;

function StartButton({ start, className }: { start: Start; className?: string }) {
  return (
    <button
      type="button"
      onClick={start.start}
      disabled={start.starting}
      className={cn(
        "inline-flex h-11 items-center rounded-md bg-neutral-950 px-5 text-[15px] font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 focus-visible:ring-offset-2 disabled:opacity-60",
        className,
      )}
    >
      {start.starting ? "Starting…" : "Start an interview"}
    </button>
  );
}

function Eyebrow({ children }: { children: string }) {
  return <p className="font-code text-xs uppercase tracking-widest text-neutral-500">{children}</p>;
}

function ExampleReport() {
  const [active, setActive] = useState<string | null>(null);
  const seek = (id: string) => {
    setActive(id);
    document.getElementById(`moment-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  return (
    <div className="grid gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 lg:grid-cols-[3fr_2fr]">
      <div className="bg-white p-5 sm:p-6">
        <p className="text-sm text-neutral-500">Example report · Pair Sum · Python</p>
        <p className="mt-3 text-neutral-800">
          You solved it and explained it well once you had the idea. The gap was testing: try your own cases before the hidden ones.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SCORES.map((score) => (
            <ScoreCard key={score.rubricId} score={score} name={coding.rubric.find((r) => r.id === score.rubricId)?.name ?? score.rubricId} onSeek={seek} />
          ))}
        </div>
      </div>
      <div className="bg-white p-5 sm:p-6">
        <p className="text-sm text-neutral-500">Timeline · pick a time in the report</p>
        <ol className="mt-3 space-y-1 text-sm">
          {MOMENTS.map((m) => (
            <li key={m.id} id={`moment-${m.id}`} className={cn("flex gap-3 rounded px-2 py-1 transition-colors", active === m.id && "bg-amber-100", !m.who && "text-neutral-500")}>
              <span className="shrink-0 font-code text-xs leading-5 tabular-nums text-neutral-500">{mmss(m.t)}</span>
              <span>{m.who ? `${m.who}: ${m.text}` : m.text}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export function LandingPage() {
  const start = useStart();
  const facts = ["Free", "No sign-in", `${totalMinutes(coding)} minutes`, LANGUAGES];

  return (
    <div className="min-h-screen bg-white font-landing text-neutral-950">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <header className="flex h-16 items-center justify-between">
          <span className="text-[17px] font-semibold tracking-tight">{APP_NAME}</span>
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/practice" className="text-neutral-600 hover:text-neutral-950">
              Your interviews
            </Link>
            <StartButton start={start} className="hidden h-9 px-4 text-sm sm:inline-flex" />
          </nav>
        </header>

        <main>
          <section className="pb-16 pt-16 sm:pb-24 sm:pt-28">
            <h1 className="max-w-4xl text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.035em] sm:text-7xl">
              Interviews are spoken. <span className="text-neutral-500">Your practice isn't.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-neutral-600">
              A voice interviewer for coding interviews. It talks with you, watches your code, gives a hint when you are stuck, and
              shows you what to work on.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <StartButton start={start} />
              <Link to="/practice" className="text-sm text-neutral-600 underline underline-offset-4 hover:text-neutral-950">
                Choose difficulty and language
              </Link>
            </div>
            {start.error && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {start.error}
              </p>
            )}
            <ul className="mt-14 grid grid-cols-2 border-t border-neutral-200 text-sm sm:grid-cols-4">
              {facts.map((fact) => (
                <li key={fact} className="border-b border-neutral-200 py-3 text-neutral-700">
                  {fact}
                </li>
              ))}
            </ul>
          </section>

          <section className="pb-20 sm:pb-28">
            <Eyebrow>Feedback</Eyebrow>
            <h2 className="mb-8 mt-3 max-w-2xl text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
              Every point in your report links to the moment it is about.
            </h2>
            <ExampleReport />
          </section>

          <section className="pb-20 sm:pb-28">
            <Eyebrow>How it works</Eyebrow>
            <ol className="mt-6 border-t border-neutral-200">
              {STEPS.map((step, i) => (
                <li key={step.title} className="grid gap-x-8 gap-y-1 border-b border-neutral-200 py-5 sm:grid-cols-[3rem_14rem_1fr]">
                  <span className="font-code text-sm text-neutral-500">0{i + 1}</span>
                  <h3 className="font-medium">{step.title}</h3>
                  <p className="max-w-xl text-neutral-600">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="border-t border-neutral-200 py-20 sm:py-28">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.025em] sm:text-5xl">Say your next answer out loud first.</h2>
            <StartButton start={start} className="mt-8" />
          </section>
        </main>

        <footer className="flex justify-between border-t border-neutral-200 py-6 text-sm text-neutral-500">
          <span>{APP_NAME}</span>
          <Link to="/privacy" className="hover:text-neutral-950">
            Privacy
          </Link>
        </footer>
      </div>
    </div>
  );
}
