import { getMode } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const coding = getMode("coding");

/**
 * The landing page's Start buttons. Signed out, they lead to sign-up, then account setup, then the app.
 * Signed in, they start a coding interview with default options and open it: a medium one, or the problem named.
 * A problem picked while signed out comes back as `/?problem=<id>` after sign-up and starts then.
 */
export function useStart() {
  const { user, profile, failed } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const picked = params.get("problem") ?? undefined;
  const [wanted, setWanted] = useState(Boolean(picked));
  const [problemId, setProblemId] = useState(picked);
  const [error, setError] = useState<string | null>(null);

  // The saved sign-in may still be loading when the button is pressed: go on once it is known.
  useEffect(() => {
    if (!wanted || user === undefined) return;
    // someone who picked a problem returns here to start it; anyone else goes on to the app
    const next = encodeURIComponent(problemId ? `/?problem=${encodeURIComponent(problemId)}` : "/practice");
    if (user === null) return void navigate(`/signup?next=${next}`);
    if (profile === undefined) return;
    if (profile === null) return void navigate(`/setup?next=${next}`);
    let cancelled = false;
    api.createSession({ mode: "coding", difficulty: "medium", language: profile.language ?? coding.options.languages[0], problemId }).then(
      (session) => !cancelled && navigate(`/interviews/${session.id}`),
      (err) => {
        if (cancelled) return;
        setWanted(false);
        // drop the picked problem from the address, so a reload doesn't try it again
        setParams({}, { replace: true });
        setError(errorMessage(err, "Couldn't start the interview. Try again."));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [wanted, user, profile, navigate, problemId, setParams]);

  const noIdentity = wanted && failed;
  return {
    starting: wanted && !failed,
    error: noIdentity ? "Couldn't load your account. Check your connection and reload the page." : error,
    start: (problem?: string) => {
      setError(null);
      setProblemId(problem);
      setWanted(true);
    },
  };
}

export type Start = ReturnType<typeof useStart>;
