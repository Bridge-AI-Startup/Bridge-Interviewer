import { useEffect, useRef } from "react"
import { VoiceRidge } from "./VoiceRidge"
import "./memory-preview.css"

const lines = [
    [
        "Explain your plan out loud.",
        "Last time you went quiet once you started coding. Can you walk me through this one as you go?",
        "Last time you went quiet while you coded. Before you start, can you talk me through your plan?",
    ],
    [
        "Check where two time slots meet.",
        "Remember those two slots that touched? What’s the first edge case you’d check today?",
        "Last time we missed two slots that touched. If one ends at 3 and the next starts at 3, should we merge them?",
    ],
    [
        "Include sorting in the runtime.",
        "Last time we missed the sort when we counted the steps. What’s the most expensive part of this one?",
        "Last time you counted the loop but left out the sort. How long does the whole solution take if we include both?",
    ],
] as const

export function MemoryPreview({ index, carry }: { index: number; carry: boolean }) {
    const wrap = useRef<HTMLDivElement>(null)
    const [note, opening, prompt] = lines[index]!
    useEffect(() => {
        if (!carry) return
        const el = wrap.current!
        const source = el.closest("#feedback")!.querySelector<HTMLElement>(".mp-note")!
        const card = source.closest<HTMLElement>(".f-sheet")!
        const end = el.querySelector<HTMLElement>(".mp-target")!
        const path = el.querySelector<SVGPathElement>("path.mp-path")!
        const motion = matchMedia("(prefers-reduced-motion: reduce)")
        const measure = () => {
            const a = card.getBoundingClientRect(),
                b = end.getBoundingClientRect(),
                box = el.getBoundingClientRect()
            const x = a.left + a.width / 2 - box.left,
                y = a.bottom - box.top
            const u = b.left + b.width / 2 - box.left,
                v = b.top - box.top
            const bend = (v - y) * 0.55
            path.setAttribute(
                "d",
                "M" + x + " " + y + " C" + x + " " + (y + bend) + " " + u + " " + (v - bend) + " " + u + " " + v,
            )
            update()
        }
        const update = () => {
            const a = card.getBoundingClientRect().bottom,
                b = end.getBoundingClientRect().top
            const p = motion.matches ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.75 - a) / Math.max(1, b - a)))
            source.style.opacity = String(Math.max(0, 1 - p * 9))
            el.style.setProperty("--travel", String(p))
            const point = path.getPointAtLength(p * path.getTotalLength())
            el.style.setProperty("--mx", point.x + "px")
            el.style.setProperty("--my", point.y + "px")
            el.style.setProperty("--reveal", String(Math.max(0, (p - 0.68) / 0.32)))
        }
        const observer = new ResizeObserver(measure)
        observer.observe(el)
        observer.observe(card)
        observer.observe(source.closest(".f-grid")!)
        observer.observe(end)
        measure()
        const report = source.closest(".f-grid")!
        report.addEventListener("transitionend", measure)
        report.addEventListener("animationend", measure)
        window.addEventListener("scroll", update, { passive: true })
        window.addEventListener("resize", measure)
        return () => {
            report.removeEventListener("transitionend", measure)
            report.removeEventListener("animationend", measure)
            source.style.removeProperty("opacity")
            observer.disconnect()
            window.removeEventListener("scroll", update)
            window.removeEventListener("resize", measure)
        }
    }, [index, carry])
    return (
        <div className={"f-grid f-more mp-preview" + (carry ? " mp-carry" : "")} id="journey" ref={wrap}>
            <div className="f-memory">
                <h2>
                    An interviewer that <span className="dim">remembers you.</span>
                </h2>
            </div>
            <div className="f-flow">
                {carry && (
                    <>
                        <svg className="mp-link" aria-hidden="true">
                            <path
                                className="mp-path"
                                pathLength="1"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeDasharray="1"
                            />
                        </svg>
                        <span className="mp-moving" aria-hidden="true">
                            {note}
                        </span>
                    </>
                )}
                <div className="mp-target">
                    <VoiceRidge seed={index * 2} />
                </div>
                <div className="mp-speech" key={index} aria-live="polite">
                    <span>Bridge · Next interview</span>
                    <p>“{carry ? prompt : opening}”</p>
                </div>
            </div>
        </div>
    )
}

export function ReportNote({ index }: { index: number }) {
    return (
        <div className="mp-source">
            <span className="mp-note">{lines[index]![0]}</span>
        </div>
    )
}
