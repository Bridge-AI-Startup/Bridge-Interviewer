import { useEffect, useRef } from "react"
import { InterviewRidge } from "./VoiceRidge"
import "./memory-preview.css"

// For each feedback example: which of the six scored areas it is about (communication, testing,
// complexity), the short note that travels down from the report card, and the note the candidate's profile would carry after five interviews like it.
const notes = [
    [5, "Explain your plan out loud.", "You went quiet while you coded in each of your last five interviews. Say your plan before you start typing."],
    [3, "Try the empty list.", "You stopped at the given examples in each of your last five interviews. Make up one case of your own before you call it done."],
    [4, "Say where the cost comes from.", "You got the runtime right but could not say why in each of your last five interviews. Name the step that costs the most."],
] as const

export function MemoryPreview({ index }: { index: number }) {
    const [weak, tag, note] = notes[index]!
    const wrap = useRef<HTMLDivElement>(null)
    // A line that draws itself, as you scroll, from the foot of the report card down to the marked
    // notch in the mountain.
    useEffect(() => {
        const el = wrap.current!
        const source = el.closest("#feedback")!.querySelector<HTMLElement>(".mp-note")!
        const card = source.closest<HTMLElement>(".f-sheet")!
        const moving = el.querySelector<HTMLElement>(".mp-moving")!
        const end = el.querySelector<SVGRectElement>(".f-dip")!
        const path = el.querySelector<SVGPathElement>("path.mp-path")!
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches
        let last = -1
        const update = () => {
            const a = card.getBoundingClientRect().bottom, b = end.getBoundingClientRect().top
            const p = still ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.75 - a) / Math.max(1, b - a)))
            if (Math.abs(p - last) < 0.002) return
            last = p
            path.style.strokeDashoffset = String(1 - p)
            // the note leaves the card, rides the line, and is gone by the time it reaches the notch
            source.style.opacity = String(Math.max(0, 1 - p * 14))
            const point = path.getPointAtLength(p * path.getTotalLength())
            moving.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%)`
            moving.style.opacity = String(Math.max(0, Math.min(1, (p - 0.07) * 14, (1 - p) * 5)))
        }
        const measure = () => {
            const a = card.getBoundingClientRect(), b = end.getBoundingClientRect(), box = el.getBoundingClientRect()
            const x = a.left + a.width / 2 - box.left, y = a.bottom - box.top
            const u = b.left + b.width / 2 - box.left, v = b.top - box.top - 6
            const bend = (v - y) * 0.55
            path.setAttribute("d", `M${x} ${y} C${x} ${y + bend} ${u} ${v - bend} ${u} ${v}`)
            last = -1
            update()
        }
        const observer = new ResizeObserver(measure)
        observer.observe(el)
        observer.observe(card)
        measure()
        window.addEventListener("scroll", update, { passive: true })
        return () => {
            observer.disconnect()
            source.style.removeProperty("opacity")
            window.removeEventListener("scroll", update)
        }
    }, [index])
    return (
        <div className="f-grid f-more mp-preview" id="journey" ref={wrap}>
            <svg className="mp-link" aria-hidden="true">
                <path className="mp-path" pathLength="1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1" strokeDashoffset="1" />
            </svg>
            <span className="mp-moving" aria-hidden="true">{tag}</span>
            <div className="f-memory">
                <h2>
                    It remembers <span className="dim">where you struggle.</span>
                </h2>
            </div>
            <div className="f-flow">
                <InterviewRidge weak={weak} />
                <div className="mp-speech" key={index} aria-live="polite">
                    <span>Your profile · Work on</span>
                    <p>{note}</p>
                </div>
            </div>
        </div>
    )
}

export function ReportNote({ index }: { index: number }) {
    return (
        <div className="mp-source">
            <span className="mp-note">{notes[index]![1]}</span>
        </div>
    )
}
