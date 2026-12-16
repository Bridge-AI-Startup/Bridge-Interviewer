import { APP_NAME } from "@interviewer/shared";
import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router";
import { Spinner } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorText, Input, Label } from "@/components/ui/field";
import { signInErrorMessage, useAuth } from "@/lib/auth";

export function SignInPage() {
  const { user, signInWithGoogle, signInWithEmail, createAccount } = useAuth();
  const location = useLocation();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user === undefined) return <Spinner />;
  if (user) {
    const from = (location.state as { from?: string } | null)?.from ?? "/";
    return <Navigate to={from} replace />;
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(signInErrorMessage(err));
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void run(() => (creating ? createAccount(email, password) : signInWithEmail(email, password)));
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-sm">
        <h1 className="text-xl font-semibold">{APP_NAME}</h1>
        <p className="mb-6 mt-1 text-sm text-stone-600">Practice technical interviews with an AI interviewer.</p>

        <Button variant="outline" className="w-full" disabled={busy} onClick={() => void run(signInWithGoogle)}>
          Continue with Google
        </Button>

        <div className="my-5 flex items-center gap-3 text-xs text-stone-400">
          <span className="h-px flex-1 bg-stone-200" />
          or
          <span className="h-px flex-1 bg-stone-200" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={creating ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full" disabled={busy}>
            {creating ? "Create account" : "Sign in"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-stone-600">
          {creating ? "Already have an account?" : "New here?"}{" "}
          <button
            type="button"
            className="font-medium text-stone-900 underline underline-offset-2"
            onClick={() => {
              setCreating(!creating);
              setError(null);
            }}
          >
            {creating ? "Sign in" : "Create an account"}
          </button>
        </p>
      </Card>
    </main>
  );
}
