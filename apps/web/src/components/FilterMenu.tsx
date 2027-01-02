import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Input } from "./ui/field";

/** A filter's button and the sheet it opens. On a phone the sheet sits at the foot of the screen. */
export function Menu({ name, chosen, wide = false, children }: { name: string; chosen: string[]; wide?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className="flex-none sm:relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-label={chosen.length > 0 ? `${name}: ${chosen.join(", ")}` : undefined}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex h-8 max-w-52 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border pl-3 pr-2 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1",
          chosen.length > 0 ? "border-ink bg-ink text-white" : "border-black/12 bg-white text-ink/80 hover:border-black/30 hover:text-ink",
        )}
      >
        {/* The button says what is chosen, so nothing has to repeat it beside the list. */}
        <span className="truncate">{chosen.length === 0 ? name : chosen.length === 1 ? chosen[0] : `${name} · ${chosen.length}`}</span>
        <ChevronDown className={cn("size-3.5 flex-none", chosen.length > 0 ? "text-white/60" : "text-ink/40")} aria-hidden />
      </button>
      {/* Closed means gone, so a search typed inside starts empty the next time. */}
      {open && (
        <div
          role="group"
          aria-label={name}
          className={cn(
            "z-30 rounded-[14px] border border-black/10 bg-white p-2 shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:bottom-4 sm:absolute sm:left-0 sm:top-full sm:mt-1.5",
            wide ? "sm:w-[540px]" : "sm:w-64",
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/** A filter with several choices: a button that opens a list of checkboxes. */
export function FilterMenu({
  name,
  options,
  chosen,
  onToggle,
  note,
}: {
  name: string;
  options: { value: string; label: string; count: number }[];
  chosen: string[];
  onToggle: (value: string) => void;
  note?: string;
}) {
  return (
    <Menu name={name} chosen={options.filter((o) => chosen.includes(o.value)).map((o) => o.label)}>
      <Choices name={name} options={options} chosen={chosen} onToggle={onToggle} note={note} />
    </Menu>
  );
}

function Choices({ name, options, chosen, onToggle, note }: Parameters<typeof FilterMenu>[0]) {
  const [search, setSearch] = useState("");
  const shown = options.filter((o) => o.label.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      {note && <p className="px-2 pb-2 pt-1 text-xs text-ink/60">{note}</p>}
      {options.length > 10 && (
        <Input type="search" aria-label={`Search ${name.toLowerCase()}`} placeholder="Search" className="mb-1.5 h-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      )}
      <div className="max-h-64 overflow-y-auto">
        {shown.map((o) => (
          <label key={o.value} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-black/[.04]">
            <input type="checkbox" className="size-4 accent-ink" checked={chosen.includes(o.value)} onChange={() => onToggle(o.value)} />
            <span className="mr-auto">{o.label}</span>
            <span className="font-mono text-xs text-ink/50">{o.count}</span>
          </label>
        ))}
        {shown.length === 0 && <p className="px-2 py-3 text-sm text-ink/50">Nothing matches.</p>}
      </div>
    </>
  );
}
