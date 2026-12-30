import { Link } from "react-router";
import { AppShell, PageHeader } from "@/components/AppShell";

const SECTIONS: [string, string][] = [
  [
    "What we keep",
    "Your account: the name and email address from your Google sign-in, and your account setup answers. For each interview: what you and the interviewer said, snapshots of your code, test results, hints and your feedback report, tied to your account.",
  ],
  [
    "Who processes it",
    "Sign-in is by Google, and accounts and interviews are stored with Supabase. Voice runs through ElevenLabs. Your code runs in isolated E2B sandboxes with no internet access. The interviewer and the report use an AI model provider (Anthropic or OpenAI). If you subscribe, Stripe takes the payment: we never see your card, and we keep only your Stripe customer number and whether your subscription is active.",
  ],
  [
    "How long",
    "Everything stays until you delete the interview from your history, which removes its transcript, code and report.",
  ],
  ["What we don't do", "We don't sell your data, share it with employers, or judge your accent or how you sound."],
];

export function PrivacyPage() {
  return (
    <AppShell>
      <PageHeader title="Privacy" sub="What Bridge keeps about your interviews, and for how long." />
      <div className="panel max-w-3xl divide-y divide-black/[.07]">
        {SECTIONS.map(([title, body]) => (
          <section key={title} className="grid gap-2 p-6 md:grid-cols-[180px_1fr] md:gap-6">
            <h2 className="label pt-1">{title}</h2>
            <p className="text-[15px] leading-relaxed text-ink/80">{body}</p>
          </section>
        ))}
      </div>
      <p className="mt-5 text-[13px] text-ink/50">
        See also <Link className="underline hover:text-ink" to="/terms">Terms and refunds</Link>.
      </p>
    </AppShell>
  );
}
