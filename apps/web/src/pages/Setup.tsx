import { GOALS, PROFILE_LANGUAGES, TIMELINES, type ProfileInput } from "@interviewer/shared";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { Spinner } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { ErrorText, Input, Label, Select } from "@/components/ui/field";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { safeNext } from "@/lib/next";

const LANGUAGE_NAMES: Record<(typeof PROFILE_LANGUAGES)[number], string> = { python: "Python", javascript: "JavaScript" };

/** Account setup: four answers, asked once, right after the first sign-in. */
export function SetupPage() {
  const { user, profile, saveProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user === undefined || (user && profile === undefined)) return <Spinner />;
  if (!user) return <Navigate to={`/signup?next=${encodeURIComponent(next)}`} replace />;
  if (profile) return <Navigate to={next} replace />;

  const googleName = (user.user_metadata?.full_name ?? user.user_metadata?.name ?? "") as string;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setSaving(true);
    try {
      await saveProfile({
        name: String(form.get("name")).trim(),
        goal: form.get("goal") as ProfileInput["goal"],
        timeline: form.get("timeline") as ProfileInput["timeline"],
        language: form.get("language") as ProfileInput["language"],
      });
      navigate(next, { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Couldn't save that. Try again."));
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <form onSubmit={submit} className="panel w-full max-w-md space-y-5 p-7">
        <div>
          <p className="label">Account setup</p>
          <h1 className="mt-2 text-[22px] leading-tight tracking-[-.01em]">A few things before your first interview</h1>
          <p className="mt-2 text-sm text-ink/60">Signed in as {user.email}.</p>
        </div>
        <div>
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" defaultValue={googleName} maxLength={80} autoComplete="name" required />
        </div>
        <div>
          <Label htmlFor="goal">What are you practising for?</Label>
          <Select id="goal" name="goal" defaultValue={GOALS[0][0]}>
            {GOALS.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="timeline">When are your interviews?</Label>
          <Select id="timeline" name="timeline" defaultValue="none">
            {TIMELINES.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="language">Language you'll code in</Label>
          <Select id="language" name="language" defaultValue="python">
            {PROFILE_LANGUAGES.map((id) => (
              <option key={id} value={id}>
                {LANGUAGE_NAMES[id]}
              </option>
            ))}
          </Select>
        </div>
        <ErrorText>{error}</ErrorText>
        <div className="flex items-center justify-between gap-3 pt-1">
          <button type="button" className="text-sm text-ink/55 underline-offset-2 hover:text-ink hover:underline" onClick={() => void signOut()}>
            Use a different account
          </button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Continue"}
          </Button>
        </div>
      </form>
    </div>
  );
}
