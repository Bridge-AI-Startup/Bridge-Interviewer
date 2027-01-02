import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  ["/practice", "Home"],
  ["/problems", "Problems"],
  ["/history", "History"],
  ["/plan", "Plan"],
  ["/privacy", "Privacy"],
] as const;

/**
 * The frame around every page but the landing page: a plain bar that stays put and a plain
 * background. The landing page's fog and big headlines stop at the door. `wide` is the
 * interview room: full width.
 */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-screen">
      <header className="hairline sticky top-0 z-20 border-b bg-paper/90 backdrop-blur">
        <div className={cn("mx-auto flex h-14 items-center gap-1", wide ? "max-w-none px-4" : "max-w-6xl px-6")}>
          <Link to="/practice" aria-label="Bridge" className="mr-auto flex items-center gap-2 font-display text-[17px]">
            <img src="/logo.png" alt="" width="28" height="28" className="size-7 object-cover" />
            <span className="max-sm:hidden">Bridge</span>
          </Link>
          <nav className="flex items-center gap-1">
            {NAV.map(([to, name]) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-2 py-1.5 text-sm transition-colors hover:text-ink sm:px-3",
                    // A phone has no room for it beside Sign out; the landing page's footer links to it.
                    to === "/privacy" && "max-sm:hidden",
                    isActive ? "bg-black/[.05] font-medium text-ink" : "text-ink/60",
                  )
                }
              >
                {name}
              </NavLink>
            ))}
            {user && (
              <button
                type="button"
                title={user.email ?? undefined}
                onClick={() => void signOut()}
                className="ml-1 whitespace-nowrap rounded-md border border-black/12 px-2 py-1.5 text-sm sm:ml-2 sm:px-3 text-ink/60 transition-colors hover:border-ink hover:text-ink"
              >
                Sign out
              </button>
            )}
          </nav>
        </div>
      </header>
      <main className={cn("mx-auto", wide ? "max-w-none px-4 py-4" : "max-w-6xl px-6 pb-20 pt-8")}>{children}</main>
    </div>
  );
}

/** A page's title row: small, with room for the page's main actions on the right. */
export function PageHeader({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[22px] leading-tight tracking-[-.01em]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink/60">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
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
