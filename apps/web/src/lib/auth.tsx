import type { ProfileDto, ProfileInput } from "@interviewer/shared";
import type { User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "./api";
import { safeNext } from "./next";
import { supabase } from "./supabase";

interface AuthState {
  /** undefined while the saved sign-in is being read; null when nobody is signed in. */
  user: User | null | undefined;
  /** undefined while it loads; null when account setup isn't finished. */
  profile: ProfileDto | null | undefined;
  /** True when the server couldn't be reached to load the profile. */
  failed: boolean;
  /** Leaves for Google and comes back to /auth/callback, then on to `next`. */
  signInWithGoogle: (next: string) => Promise<string | null>;
  saveProfile: (input: ProfileInput) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  // The profile, remembered with whose it is, so a change of person never shows the last one's.
  const [loaded, setLoaded] = useState<{ userId: string; profile: ProfileDto | null; failed: boolean } | null>(null);

  useEffect(() => {
    // Fires once with the saved sign-in (after any return from Google is handled), then on every change.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user ?? null;
      // A refreshed sign-in for the same person keeps the same object, so pages don't reload.
      setUser((current) => (current && next && current.id === next.id ? current : next));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    api.profile().then(
      (profile) => !cancelled && setLoaded({ userId, profile, failed: false }),
      () => !cancelled && setLoaded({ userId, profile: null, failed: true }),
    );
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const mine = userId && loaded?.userId === userId ? loaded : null;
  const failed = mine?.failed ?? false;
  const profile = user === null ? null : mine && !mine.failed ? mine.profile : undefined;

  const signInWithGoogle = useCallback(async (next: string) => {
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext(next))}`;
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    return error ? "Couldn't reach Google sign-in. Try again." : null;
  }, []);

  const saveProfile = useCallback(
    async (input: ProfileInput) => {
      const profile = await api.saveProfile(input);
      if (userId) setLoaded({ userId, profile, failed: false });
    },
    [userId],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, profile, failed, signInWithGoogle, saveProfile, signOut }),
    [user, profile, failed, signInWithGoogle, saveProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
