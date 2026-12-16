import { APP_NAME } from "@interviewer/shared";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className={cn("mx-auto flex h-14 items-center justify-between px-4", wide ? "max-w-none" : "max-w-5xl")}>
          <Link to="/" className="font-semibold">
            {APP_NAME}
          </Link>
          {user && (
            <nav className="flex items-center gap-3 text-sm text-stone-600">
              <Link to="/history" className="hover:text-stone-900">
                History
              </Link>
              <span className="hidden text-stone-400 sm:inline">{user.email}</span>
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                Sign out
              </Button>
            </nav>
          )}
        </div>
      </header>
      <main className={cn("mx-auto px-4", wide ? "max-w-none py-4" : "max-w-5xl py-10")}>{children}</main>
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
