import { APP_NAME } from "@interviewer/shared";
import { Link } from "react-router";

export function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 text-sm leading-6 text-stone-700">
      <Link to="/" className="text-stone-600 hover:text-stone-900">
        ← {APP_NAME}
      </Link>
      <h1 className="mb-4 mt-6 text-2xl font-semibold text-stone-900">Privacy</h1>
      <h2 className="mt-6 font-semibold text-stone-900">What we keep</h2>
      <p>
        No account or email address. For each interview: what you and the interviewer said, snapshots of your code,
        test results, hints and your feedback report, tied to an anonymous ID kept in this browser. If you choose to record, a video of your screen and microphone.
      </p>
      <h2 className="mt-6 font-semibold text-stone-900">Who processes it</h2>
      <p>
        Voice runs through ElevenLabs. Your code runs in isolated E2B sandboxes with no internet access. The interviewer
        and the report use an AI model provider (Anthropic or OpenAI). Recordings are stored in our cloud storage.
      </p>
      <h2 className="mt-6 font-semibold text-stone-900">How long</h2>
      <p>
        Recordings are deleted after 30 days. Everything else stays until you delete the interview from your history,
        which removes its transcript, code, report and recording.
      </p>
      <h2 className="mt-6 font-semibold text-stone-900">What we don't do</h2>
      <p>We don't sell your data, share it with employers, or judge your accent or how you sound.</p>
    </main>
  );
}
