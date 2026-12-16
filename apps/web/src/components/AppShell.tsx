import { APP_NAME } from "@interviewer/shared";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useAuth } from "@/lib/auth";
import { Button } from "./ui/button";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <Link to="/" className="font-semibold">
            {APP_NAME}
          </Link>
          {user && (
            <div className="flex items-center gap-3 text-sm text-stone-600">
              <span className="hidden sm:inline">{user.email}</span>
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10">{children}</main>
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex justify-center py-16 text-sm text-stone-500">
      {label}…
    </div>
  );
}
