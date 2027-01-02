import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "./ui/field";

/** A filter with several choices: a button that opens a list of checkboxes. On a phone the list sits at the foot of the screen. */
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
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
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

  const shown = options.filter((o) => o.label.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setSearch("");
        }}
        className={cn(
          "flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border bg-white px-3 text-sm transition-colors hover:border-black/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink",
          chosen.length > 0 ? "border-ink font-medium" : "border-black/12",
        )}
      >
        {name}
        {chosen.length > 0 && <span className="mark-lime font-mono text-[11px]">{chosen.length}</span>}
        <ChevronDown className="size-3.5 text-ink/45" aria-hidden />
      </button>
      {open && (
        <div
          role="group"
          aria-label={name}
          className="z-30 rounded-[14px] border border-black/10 bg-white p-2 shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:bottom-4 sm:absolute sm:left-0 sm:top-full sm:mt-1.5 sm:w-64"
        >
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
        </div>
      )}
    </div>
  );
}
