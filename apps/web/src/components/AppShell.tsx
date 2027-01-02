import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  ["/practice", "Home"],
  ["/problems", "Problems"],
  ["/history", "History"],
] as const;
// Things about the account, not about practising: kept out of the bar, behind the round button.
const ACCOUNT = [
  ["/plan", "Plan"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
] as const;

/** The round button at the end of the bar: plan, privacy and signing out. */
function AccountMenu() {
  const { user, profile, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  if (!user) return null;
  const name = profile?.name ?? user.email ?? "";
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("") || "?";
  const onAccountPage = ACCOUNT.some(([to]) => to === pathname);
  return (
    <div className="relative ml-2">
      <button
        type="button"
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex size-9 cursor-pointer items-center justify-center rounded-full border font-label text-[12px] uppercase transition-colors hover:border-ink",
          open || onAccountPage ? "border-ink bg-ink text-white" : "border-black/15 bg-white text-ink",
        )}
      >
        {initials}
      </button>
      {open && (
        <>
          <button type="button" aria-hidden tabIndex={-1} className="fixed inset-0 z-20 cursor-default" onClick={() => setOpen(false)} />
          <div role="menu" className="panel absolute right-0 top-11 z-30 w-56 bg-white p-1.5 text-sm shadow-[0_12px_32px_rgba(0,0,0,.10)]">
            <p className="truncate px-3 pb-2 pt-1.5 text-[13px] text-ink/50">{user.email ?? name}</p>
            {ACCOUNT.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={({ isActive }) => cn("block rounded-md px-3 py-2 transition-colors hover:bg-black/[.05]", isActive && "font-medium")}
              >
                {label}
              </NavLink>
            ))}
            <button
              type="button"
              role="menuitem"
              onClick={() => void signOut()}
              className="hairline mt-1 block w-full cursor-pointer rounded-md border-t px-3 py-2 text-left text-ink/65 transition-colors hover:bg-black/[.05] hover:text-ink"
            >
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * The frame around every page but the landing page: a plain bar that stays put and a plain
 * background. The landing page's fog and big headlines stop at the door. `wide` is the
 * interview room: full width.
 */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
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
                    isActive ? "bg-black/[.05] font-medium text-ink" : "text-ink/60",
                  )
                }
              >
                {name}
              </NavLink>
            ))}
            <AccountMenu />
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
