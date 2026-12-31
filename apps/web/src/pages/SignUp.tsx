import { useState, type FormEvent } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { Spinner } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { ErrorText, Input, Label } from "@/components/ui/field";
import { useAuth } from "@/lib/auth";
import { safeNext } from "@/lib/next";
import { supabase } from "@/lib/supabase";

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

/** Local work and the browser tests sign in as a test user made in the Supabase dashboard. Never built into the live site. */
function TestSignIn({ onError }: { onError: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: String(form.get("email")), password: String(form.get("password")) });
    setBusy(false);
    if (error) onError("That test email and password didn't work.");
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-3 border-t border-black/[.07] pt-5">
      <p className="label">Development only: test account</p>
      <div>
        <Label htmlFor="test-email">Email</Label>
        <Input id="test-email" name="email" type="email" autoComplete="username" required />
      </div>
      <div>
        <Label htmlFor="test-password">Password</Label>
        <Input id="test-password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <Button type="submit" variant="outline" className="w-full" disabled={busy}>
        Sign in as test user
      </Button>
    </form>
  );
}

/**
 * The one way in: every landing page Start button leads here when nobody is signed in.
 * `/login` shows the same page worded for someone coming back; the Google button does both jobs.
 */
export function SignUpPage({ returning = false }: { returning?: boolean }) {
  const { user, signInWithGoogle } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user === undefined) return <Spinner />;
  if (user) return <Navigate to={next} replace />;

  async function google() {
    setError(null);
    setLeaving(true);
    const problem = await signInWithGoogle(next);
    if (problem) {
      setError(problem);
      setLeaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <Link to="/" className="mb-8 flex items-center gap-2 font-display text-[19px]">
        <img src="/logo.png" alt="" width="32" height="32" className="size-8 object-cover" />
        Bridge
      </Link>
      <div className="panel w-full max-w-sm p-7">
        <h1 className="text-[22px] leading-tight tracking-[-.01em]">{returning ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/60">
          {returning
            ? "Log in to get to your interviews and feedback."
            : "Your interviews and feedback are saved to it, so you can pick up on any device."}
        </p>
        <Button className="mt-6 w-full bg-white text-ink ring-1 ring-black/15 hover:bg-white hover:ring-ink" onClick={google} disabled={leaving}>
          <GoogleMark />
          {leaving ? "Opening Google…" : "Continue with Google"}
        </Button>
        <ErrorText className="mt-3">{error}</ErrorText>
        <p className="mt-5 text-xs leading-relaxed text-ink/50">
          {returning ? "New here? The same button creates your account." : "Already have an account? The same button signs you in."} See what we keep in our{" "}
          <Link to="/privacy" className="underline underline-offset-2 hover:text-ink">
            privacy notes
          </Link>
          .
        </p>
        {import.meta.env.DEV && <TestSignIn onError={setError} />}
      </div>
    </div>
  );
}

/** Where Google sends people back. The sign-in is finished by the time `user` is known. */
export function AuthCallbackPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const refused = params.get("error_description") ?? params.get("error");

  if (user) return <Navigate to={next} replace />;
  if (user === undefined && !refused) return <Spinner />;
  return (
    <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm text-ink/70">Sign-in didn't finish. Nothing was saved.</p>
      <Link to={`/signup?next=${encodeURIComponent(next)}`} className="text-sm underline underline-offset-2">
        Try again
      </Link>
    </div>
  );
}
