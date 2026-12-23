import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { cn } from "@/lib/utils";
import { Shader } from "@/pages/landing/Landing";

const NAV = [
  ["/practice", "Practice"],
  ["/history", "History"],
  ["/privacy", "Privacy"],
] as const;

/** The frame around every page but the landing page. `wide` is the interview room: full width, no backdrop. */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="relative min-h-screen">
      {!wide && (
        <div className="app-fog" aria-hidden>
          <Shader mode={0} />
        </div>
      )}
      <header className="relative z-10">
        <div className={cn("mx-auto flex items-center gap-7", wide ? "h-14 max-w-none px-4" : "h-[68px] max-w-5xl px-6")}>
          <Link to="/practice" className="mr-auto flex items-center gap-2 font-display text-lg">
            <img src="/logo.png" alt="" width="32" height="32" className="size-8 object-cover" />
            Bridge
          </Link>
          <nav className="flex items-center gap-6">
            {NAV.map(([to, name]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn("font-label text-[12.5px] uppercase tracking-[.42px] transition-colors hover:text-ink", isActive ? "text-ink" : "text-ink/60")
                }
              >
                {name}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className={cn("relative z-10 mx-auto", wide ? "max-w-none px-4 py-4" : "max-w-5xl px-6 pb-24 pt-12")}>{children}</main>
    </div>
  );
}

export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="label flex justify-center py-16">
      {label}…
    </div>
  );
}
