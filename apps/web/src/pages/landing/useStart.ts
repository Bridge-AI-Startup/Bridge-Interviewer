import { getMode } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const coding = getMode("coding");

/**
 * The landing page's Start buttons. Signed out, they lead to sign-up, then account setup, then the app.
 * Signed in, they start a coding interview with default options and open it: a medium one, or the problem named.
 */
export function useStart() {
  const { user, profile, failed } = useAuth();
  const navigate = useNavigate();
  const [wanted, setWanted] = useState(false);
  const [problemId, setProblemId] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  // The saved sign-in may still be loading when the button is pressed: go on once it is known.
  useEffect(() => {
    if (!wanted || user === undefined) return;
    if (user === null) return void navigate("/signup?next=/practice");
    if (profile === undefined) return;
    if (profile === null) return void navigate("/setup?next=/practice");
    let cancelled = false;
    api.createSession({ mode: "coding", difficulty: "medium", language: profile.language ?? coding.options.languages[0], problemId }).then(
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
  }, [wanted, user, profile, navigate, problemId]);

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
