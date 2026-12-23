import { AppShell } from "@/components/AppShell";

const SECTIONS: [string, string][] = [
  [
    "What we keep",
    "No account or email address. For each interview: what you and the interviewer said, snapshots of your code, test results, hints and your feedback report, tied to an anonymous ID kept in this browser. If you choose to record, a video of your screen and microphone.",
  ],
  [
    "Who processes it",
    "Voice runs through ElevenLabs. Your code runs in isolated E2B sandboxes with no internet access. The interviewer and the report use an AI model provider (Anthropic or OpenAI). Recordings are stored in our cloud storage.",
  ],
  [
    "How long",
    "Recordings are deleted after 30 days. Everything else stays until you delete the interview from your history, which removes its transcript, code, report and recording.",
  ],
  ["What we don't do", "We don't sell your data, share it with employers, or judge your accent or how you sound."],
];

export function PrivacyPage() {
  return (
    <AppShell>
      <h1 className="rise text-[clamp(34px,4.6vw,52px)] leading-[1.06] tracking-[-.02em]">Privacy</h1>
      <div className="panel rise mt-9 max-w-3xl divide-y divide-black/[.07]" style={{ animationDelay: "120ms" }}>
        {SECTIONS.map(([title, body]) => (
          <section key={title} className="grid gap-2 p-6 md:grid-cols-[180px_1fr] md:gap-6">
            <h2 className="label pt-1">{title}</h2>
            <p className="text-[15px] leading-relaxed text-ink/80">{body}</p>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
