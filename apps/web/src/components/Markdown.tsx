import type { ReactNode } from "react";

/** Renders the small Markdown subset used in problem statements: paragraphs, lists, bold and code. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`"))
      return (
        <code key={i} className="rounded-[5px] bg-black/5 px-1 py-0.5 font-mono text-[0.82em] text-slate-600">
          {part.slice(1, -1)}
        </code>
      );
    return part;
  });
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.trim().split(/\n\s*\n/);
  return (
    <div className="space-y-3 text-[14.5px] leading-[1.5] text-slate-800">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const items = lines.filter((l) => l.startsWith("- "));
        const intro = lines.filter((l) => !l.startsWith("- "));
        return (
          <div key={i}>
            {intro.length > 0 && <p>{inline(intro.join(" "))}</p>}
            {items.length > 0 && (
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {items.map((item, j) => (
                  <li key={j}>{inline(item.slice(2))}</li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
