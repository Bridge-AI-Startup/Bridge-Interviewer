import { APP_NAME } from "@interviewer/shared";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

const STEPS = [
  { title: "Pick a problem", body: "Choose a difficulty and Python or JavaScript. You get an original problem you haven't seen here before." },
  { title: "Talk it through", body: "The interviewer asks questions, watches your code and tests as you work, and nudges you when you're stuck." },
  { title: "Get specific feedback", body: "Scores for understanding, approach, correctness, testing, complexity and communication, each tied to a moment you can replay." },
];

export function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <span className="font-semibold">{APP_NAME}</span>
        <Link to="/sign-in" className="text-sm text-stone-600 hover:text-stone-900">
          Sign in
        </Link>
      </header>
      <main className="mx-auto max-w-5xl px-4">
        <section className="py-16 sm:py-24">
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">Practice coding interviews out loud, with an AI interviewer.</h1>
          <p className="mt-4 max-w-xl text-lg text-stone-600">
            A realistic 40-minute interview: clarify the problem, explain your approach, write and test code, discuss
            complexity. Then see exactly what went well and what to practice next.
          </p>
          <div className="mt-8 flex items-center gap-4">
            <Link to="/sign-in">
              <Button>Get started free</Button>
            </Link>
            <span className="text-sm text-stone-500">Free beta: 3 interviews. No card needed.</span>
          </div>
        </section>
        <section className="grid gap-6 border-t border-stone-200 py-12 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title}>
              <p className="text-sm font-medium text-stone-500">{i + 1}</p>
              <h2 className="mt-1 font-semibold">{step.title}</h2>
              <p className="mt-1 text-sm text-stone-600">{step.body}</p>
            </div>
          ))}
        </section>
        <section className="border-t border-stone-200 py-12 text-sm text-stone-600">
          <h2 className="mb-2 font-semibold text-stone-900">Coming next</h2>
          <p>Behavioral and system design interviews.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto max-w-5xl px-4 py-8 text-xs text-stone-500">
      <Link to="/privacy" className="hover:text-stone-900">
        Privacy
      </Link>
    </footer>
  );
}
