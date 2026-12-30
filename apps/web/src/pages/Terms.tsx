import type { ReactNode } from "react";
import { Link } from "react-router";
import { AppShell, PageHeader } from "@/components/AppShell";

const CONTACT = "saaz.m@icloud.com";
const mail = (
  <a className="underline underline-offset-2 hover:text-ink" href={`mailto:${CONTACT}`}>
    {CONTACT}
  </a>
);

const SECTIONS: [string, ReactNode][] = [
  [
    "What Bridge is",
    "Bridge is practice for technical interviews with an AI interviewer. It is practice, not a promise: we can't guarantee an interview, an offer or a job. The interviewer and the feedback are produced by AI and can be wrong, so use your own judgement.",
  ],
  [
    "Your account",
    "You sign in with Google and the account is for you alone. Keep it to one person, and don't use scripts or bots to run interviews. We can limit or close an account that is shared, resold or used to overload the service.",
  ],
  [
    "Free and Unlimited",
    "A free account gets its first 3 spoken interviews, then one a week. Text interviews are always open. Unlimited removes the limit on spoken interviews for your own practice and costs $19 a month, charged to your card by Stripe on the same day each month until you cancel. If we change the price, we'll email you before your next payment.",
  ],
  [
    "Cancelling",
    <>
      Cancel any time from the <Link className="underline underline-offset-2 hover:text-ink" to="/plan">Plan</Link> page. You keep Unlimited
      until the end of the month you paid for and you aren't charged again.
    </>,
  ],
  [
    "Refunds",
    <>
      If Unlimited isn't for you, email {mail} within 7 days of your first payment and we'll refund it in full. Unlimited ends when the
      refund is made. Later monthly payments aren't refunded, unless the law where you live says otherwise.
    </>,
  ],
  [
    "Problems and your work",
    "The code and answers you write are yours. The interview problems are for your own practice here: please don't copy or republish them.",
  ],
  [
    "When things break",
    "We work to keep Bridge running, but it can be slow or unavailable, and voice depends on other companies' services. Bridge is provided as it is. As far as the law allows, we aren't liable for more than you paid us in the 12 months before a claim.",
  ],
  [
    "Changes and contact",
    <>
      We may update these terms, and the date below changes when we do. If a change matters to people who pay, we'll email them first.
      Questions: {mail}.
    </>,
  ],
];

export function TermsPage() {
  return (
    <AppShell>
      <PageHeader title="Terms and refunds" sub="What you get, what it costs, and how to cancel or get your money back." />
      <div className="panel max-w-3xl divide-y divide-black/[.07]">
        {SECTIONS.map(([title, body]) => (
          <section key={title} className="grid gap-2 p-6 md:grid-cols-[180px_1fr] md:gap-6">
            <h2 className="label pt-1">{title}</h2>
            <p className="text-[15px] leading-relaxed text-ink/80">{body}</p>
          </section>
        ))}
      </div>
      <p className="mt-5 text-[13px] text-ink/50">
        Last updated December 30, 2026. See also <Link className="underline hover:text-ink" to="/privacy">Privacy</Link>.
      </p>
    </AppShell>
  );
}
