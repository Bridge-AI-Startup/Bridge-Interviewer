import { useEffect, useRef, useState } from "react"
import "./roadmap.css"

const scenes = ["trail", "timeline", "calendar"] as const
const stops = [
    [
        1,
        "First mock",
        "You solve it, but go quiet for two minutes while you code.",
        "“I was just thinking through the loop.”",
    ],
    [
        3,
        "Think out loud",
        "This time, you explain the next step before you type it.",
        "“I’ll sort the slots so I can compare neighbors.”",
    ],
    [
        6,
        "Test the edge",
        "You catch the bug before the interviewer has to point it out.",
        "“Wait. What if the two slots touch?”",
    ],
    [
        10,
        "Handle a follow-up",
        "You explain exactly where the runtime comes from.",
        "“Sorting takes n log n. The scan is linear.”",
    ],
    [
        14,
        "Interview day",
        "A familiar question comes up. You take a breath and walk them through it.",
        "“Let me try a small example first.”",
    ],
    [
        18,
        "The offer",
        "The email arrives. This time, you get to call your friends with good news.",
        "“We’d love to have you join our engineering team.”",
    ],
] as const

// Layered silhouettes with finer detail along each ridge.
function ridge(layer: number) {
    const heights = [
        [240, 160, 250, 130, 215, 85, 200, 100, 210, 64, 186, 114, 190],
        [170, 250, 150, 270, 175, 285, 230, 156, 250, 225, 140, 245, 132],
        [260, 218, 276, 300, 360, 260, 320, 310, 255, 300, 235, 195, 265],
        [310, 357, 322, 406, 385, 440, 375, 400, 335, 366, 314, 290, 320],
    ][layer]!
    let path = "M0 540"
    for (let x = 0; x < 1200; x += 2) {
        const i = Math.floor(x / 100)
        const t = x / 100 - i
        const a = x + layer * 71
        const y =
            heights[i]! * (1 - t) +
            heights[i + 1]! * t +
            8 * Math.sin(a / 13) +
            4 * Math.cos(a / 5) +
            3 * Math.sin(a * 7)
        path += " L" + x + " " + Math.round(y)
    }
    return path + " L1200 540Z"
}
const ranges = [0, 1, 2, 3].map(ridge)
const positions = [
    [7, 76],
    [25, 61],
    [42, 69],
    [58, 46],
    [74, 52],
    [92, 29],
] as const

function Trail({ step, select }: { step: number; select: (i: number) => void }) {
    return (
        <div className="rm-trail">
            <svg viewBox="0 0 1200 540" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                    {ranges.map((_, i) => (
                        <linearGradient key={i} id={"range" + i} x2="0" y2="1">
                            <stop stopColor={["#9ba2c2", "#747fa6", "#505f82", "#243150"][i]} />
                            <stop offset="1" stopColor={["#fce8df", "#d3d7ec", "#a5b0c9", "#26304a"][i]} />
                        </linearGradient>
                    ))}
                </defs>
                {ranges.map((d, i) => (
                    <path key={i} d={d} fill={"url(#range" + i + ")"} />
                ))}
            </svg>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {[
                    "M7 76 C18 76 12 61 25 61",
                    "M25 61 C38 61 32 69 42 69",
                    "M42 69 C56 69 43 46 58 46",
                    "M58 46 C73 46 65 52 74 52",
                    "M74 52 C89 52 77 29 92 29",
                ].map((d, i) => (
                    <g key={d}>
                        <path d={d} strokeDasharray="4 6" opacity=".68" />
                        <path
                            d={d}
                            opacity={step > i ? 1 : 0}
                            className="rm-lit"
                        />
                    </g>
                ))}
            </svg>
            {positions.map(([x, y], i) => (
                <button
                    key={i}
                    style={{ left: x + "%", top: y + "%" }}
                    aria-pressed={step === i}
                    onClick={() => select(i)}
                >
                    <span>{stops[i]![1]}</span>
                </button>
            ))}
        </div>
    )
}

export function Roadmap() {
    const root = useRef<HTMLElement>(null)
    const [scene, setScene] = useState(
        () => scenes.find((s) => s === new URLSearchParams(location.search).get("roadmap")) ?? "trail",
    )
    const [step, setStep] = useState(0)
    const [day, title, detail, quote] = stops[step]!
    const last = step === stops.length - 1
    useEffect(() => {
        const el = root.current!
        const update = () => {
            const distance = el.offsetHeight - el.firstElementChild!.clientHeight
            const progress = -el.getBoundingClientRect().top / distance
            setStep(Math.min(5, Math.max(0, Math.floor(progress * 6))))
        }
        const frame = requestAnimationFrame(() => {
            el.scrollIntoView({ behavior: "instant" })
            update()
        })
        window.addEventListener("scroll", update, { passive: true })
        return () => {
            cancelAnimationFrame(frame)
            window.removeEventListener("scroll", update)
        }
    }, [])
    const select = (i: number) => {
        const el = root.current!
        const distance = el.offsetHeight - el.firstElementChild!.clientHeight
        window.scrollBy({ top: el.getBoundingClientRect().top + (distance * (i + 0.5)) / 6, behavior: "instant" })
        setStep(i)
    }
    return (
        <section ref={root} className="rm">
            <div className={"rm-view rm-" + scene + "-view"}>
                <nav aria-label="Roadmap preview">
                    {scenes.map((s) => (
                        <button
                            key={s}
                            aria-pressed={scene === s}
                            onClick={() => {
                                setScene(s)
                                const url = new URL(location.href)
                                url.searchParams.set("roadmap", s)
                                history.replaceState(history.state, "", url)
                            }}
                        >
                            {s}
                        </button>
                    ))}
                </nav>
                <div className="rm-content">
                    <div className="rm-heading">
                        <small>One possible journey</small>
                        <h2>Practice until it feels familiar.</h2>
                    </div>
                    {scene === "trail" && <Trail step={step} select={select} />}
                    {scene === "timeline" && (
                        <div className="rm-stack">
                            {stops.map(([d, label, , line], i) => (
                                <button
                                    key={d}
                                    aria-pressed={i === step}
                                    onClick={() => select(i)}
                                    style={{
                                        transform:
                                            "translateY(" +
                                            (i - step) * 104 +
                                            "px) scale(" +
                                            (1 - Math.abs(i - step) * 0.065) +
                                            ")",
                                        opacity: Math.max(0.05, 1 - Math.abs(i - step) * 0.34),
                                    }}
                                >
                                    <small>
                                        Day {d} · {label}
                                    </small>
                                    <strong>{line}</strong>
                                </button>
                            ))}
                        </div>
                    )}
                    {scene === "calendar" && (
                        <div className="rm-calendar">
                            <strong>Interview prep</strong>
                            <div>
                                {["M", "T", "W", "T", "F", "S", "S"].map((w, i) => (
                                    <small key={i}>{w}</small>
                                ))}
                                {Array.from({ length: 21 }, (_, i) => {
                                    const k = stops.findIndex(([d]) => d === i + 1)
                                    return k < 0 ? (
                                        <span key={i}>{i + 1}</span>
                                    ) : (
                                        <button
                                            key={i}
                                            aria-label={"Day " + (i + 1) + " " + stops[k]![1]}
                                            aria-pressed={step === k}
                                            onClick={() => select(k)}
                                        >
                                            {k < step ? "✓" : i === 17 ? "✉" : i + 1}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                    <article key={step} aria-live="polite">
                        <small>{last ? "✉  Example offer email" : "Day " + day + "  /  " + title}</small>
                        <p>{last && scene !== "timeline" ? quote : detail}</p>
                        {scene === "calendar" && !last && <blockquote>{quote}</blockquote>}
                    </article>
                </div>
                <div className="rm-controls">
                    <button aria-label="Previous milestone" disabled={!step} onClick={() => select(step - 1)}>
                        ←
                    </button>
                    <small>0{step + 1} / 06</small>
                    <button aria-label="Next milestone" disabled={last} onClick={() => select(step + 1)}>
                        →
                    </button>
                </div>
            </div>
        </section>
    )
}
