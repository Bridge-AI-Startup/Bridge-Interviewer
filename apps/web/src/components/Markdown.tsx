import type { ReactNode } from "react";

/** Renders the Markdown subset used in problem statements: paragraphs, lists, bold, italics, code, headings and tables. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|`[^`]+`|(?<![\w*])\*[^\s*](?:[^*]*[^\s*])?\*(?![\w*]))/g).map((part, i) => {
    if (part.startsWith("***") && part.endsWith("***") && part.length > 6) return <strong key={i}><em>{part.slice(3, -3)}</em></strong>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`"))
      return (
        <code key={i} className="rounded-[5px] bg-black/5 px-1 py-0.5 font-mono text-[0.82em] text-slate-600">
          {part.slice(1, -1)}
        </code>
      );
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}

export function Markdown({ source }: { source: string }) {
  // Code blocks come out first: they may hold blank lines.
  const blocks = source
    .trim()
    .split(/^(```[^\n]*\n[\s\S]*?\n```)[ \t]*$/m)
    .flatMap((piece) => (piece.startsWith("```") ? [piece] : piece.split(/\n\s*\n/)))
    .filter((block) => block.trim());
  return (
    <div className="space-y-3 text-[14.5px] leading-[1.5] text-slate-800">
      {blocks.map((block, i) => {
        if (block.startsWith("```")) {
          return (
            <pre key={i} className="overflow-x-auto rounded-[10px] bg-black/[.04] p-3 font-mono text-xs leading-5 text-slate-700">
              {block.split("\n").slice(1, -1).join("\n")}
            </pre>
          );
        }
        const lines = block.trim().split("\n");
        const heading = lines.length === 1 && /^#{1,6} (.+)$/.exec(lines[0]!);
        if (heading) {
          return (
            <h3 key={i} className="font-sans text-sm font-semibold tracking-normal">
              {inline(heading[1]!)}
            </h3>
          );
        }
        if (lines.length > 1 && lines[0]!.startsWith("|") && /^\|[\s:|-]+\|$/.test(lines[1]!)) {
          const [head, , ...rows] = lines.map((l) => l.replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim()));
          return (
            <div key={i} className="overflow-x-auto">
              <table className="text-left text-[13px] [&_td]:border [&_td]:border-black/10 [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:border-black/10 [&_th]:px-2 [&_th]:py-1">
                <thead>
                  <tr>{head!.map((cell, j) => <th key={j}>{inline(cell)}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((row, r) => (
                    <tr key={r}>{row.map((cell, j) => <td key={j}>{inline(cell)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        const numbered = lines.some((l) => /^\d+\. /.test(l));
        const marker = numbered ? /^\d+\. / : /^- /;
        const first = lines.findIndex((l) => marker.test(l));
        const intro = first < 0 ? lines : lines.slice(0, first);
        // A line that isn't a new item carries on the one above it.
        const items: string[] = [];
        for (const line of first < 0 ? [] : lines.slice(first)) {
          if (marker.test(line)) items.push(line.replace(marker, ""));
          else items[items.length - 1] += ` ${line.trim().replace(/^- /, "")}`;
        }
        const List = numbered ? "ol" : "ul";
        return (
          <div key={i}>
            {intro.length > 0 && <p>{inline(intro.join(" "))}</p>}
            {items.length > 0 && (
              <List start={numbered ? Number.parseInt(lines[first]!, 10) : undefined} className={numbered ? "mt-1 list-decimal space-y-1 pl-5" : "mt-1 list-disc space-y-1 pl-5"}>
                {items.map((item, j) => (
                  <li key={j}>{inline(item)}</li>
                ))}
              </List>
            )}
          </div>
        );
      })}
    </div>
  );
}
