import { getMode } from "@interviewer/shared";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const coding = getMode("coding");

/** Starts a medium coding interview with default options and opens it. */
export function useStart() {
  const { user, failed } = useAuth();
  const navigate = useNavigate();
  const [wanted, setWanted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The guest identity may still be loading when the button is pressed: start once it is ready.
  useEffect(() => {
    if (!wanted || !user) return;
    let cancelled = false;
    api.createSession({ mode: "coding", difficulty: "medium", language: coding.options.languages[0] }).then(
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
  }, [wanted, user, navigate]);

  const noIdentity = wanted && failed;
  return {
    starting: wanted && !failed,
    error: noIdentity ? "Couldn't start a session. Check your connection and reload the page." : error,
    start: () => {
      setError(null);
      setWanted(true);
    },
  };
}

export type Start = ReturnType<typeof useStart>;
