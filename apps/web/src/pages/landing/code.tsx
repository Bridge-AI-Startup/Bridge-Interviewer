// The example solution the landing page types out, and its colouring.
import type { ReactNode } from "react";

export const CODE = [
    "def merge_intervals(intervals):",
    "    intervals.sort()",
    "    merged = [intervals[0]]",
    "    for start, end in intervals[1:]:",
    "        last = merged[-1]",
    "        # does it overlap the last one?",
    "        if start < last[1]:",
    "            last[1] = max(last[1], end)",
    "        else:",
    "            merged.append([start, end])",
    "    return merged",
]

export const reduced = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

const KW = /(#.*$)|\b(def|for|in|if|else|return)\b|\b(\d+)\b|\b(max|append|sort)\b/g

export function hl(s: string) {
    const out: ReactNode[] = []
    let last = 0
    let m: RegExpExecArray | null
    KW.lastIndex = 0
    while ((m = KW.exec(s))) {
        if (m.index > last) out.push(s.slice(last, m.index))
        const cls = m[1] ? "bw-c" : m[2] ? "bw-k" : m[3] ? "bw-n" : "bw-f"
        out.push(
            <span key={m.index} className={cls}>
                {m[0]}
            </span>
        )
        last = m.index + m[0].length
    }
    if (last < s.length) out.push(s.slice(last))
    return out
}
