import { onAuthStateChanged, signInAnonymously, signOut, type User } from "firebase/auth";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { auth } from "./firebase";

interface AuthState {
  /** undefined until this browser's guest identity is ready. */
  user: User | undefined;
  /** True when the guest identity could not be created. */
  failed: boolean;
}

const AuthContext = createContext<AuthState | null>(null);

/**
 * There is no sign-in screen. Each browser gets an anonymous Firebase user,
 * so the server still sees a verified user ID and interviews stay private.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, (current) => {
        if (!current) {
          signInAnonymously(auth).catch(() => setFailed(true));
          return;
        }
        // A remembered guest can stop existing (the local emulator forgets
        // users when it restarts). Check it still works; if not, start a new one.
        current.getIdToken().then(
          () => setUser(current),
          (error: { code?: string }) => {
            if (error?.code === "auth/network-request-failed") setFailed(true);
            else void signOut(auth);
          },
        );
      }),
    [],
  );

  const value = useMemo<AuthState>(() => ({ user, failed }), [user, failed]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
