// Framer code component: the hero card for the practice interviewer.
// Shows the editor, the interviewer speaking, a timeline of one interview,
// and the feedback note for whichever part of the timeline is selected.
import { useState } from "react"
import { addPropertyControls, ControlType } from "framer"

const MONO = '"Geist Mono", "JetBrains Mono", ui-monospace, Menlo, monospace'
const SANS = '"Inter", "DM Sans", system-ui, sans-serif'

type Kind = "ask" | "plan" | "code" | "edge"

const KINDS: Record<Kind, { label: string; color: string; ink: string }> = {
    ask: { label: "Asks questions", color: "#7ea3f1", ink: "#2d55b5" },
    plan: { label: "Explains the plan", color: "#e9b565", ink: "#8a5a0c" },
    code: { label: "Writes code", color: "#a58cf0", ink: "#5b3fc0" },
    edge: { label: "Checks edge cases", color: "#86c9a6", ink: "#2f7a55" },
}

// One practice interview, in order. `flex` is the share of the bar.
const SEGMENTS: {
    kind: Kind
    flex: number
    time: string
    title: string
    body: string
}[] = [
    {
        kind: "ask",
        flex: 3,
        time: "0:40 to 3:10",
        title: "Asked whether the slots arrive sorted",
        body: "You checked the input before planning anything. The answer was no, which changed your approach.",
    },
    {
        kind: "plan",
        flex: 5,
        time: "3:10 to 7:45",
        title: "Explained sort-then-sweep before typing",
        body: "You said why sorting by start time makes one pass enough, and gave the cost of the sort without being asked.",
    },
    {
        kind: "code",
        flex: 9,
        time: "7:45 to 12:41",
        title: "Wrote the loop while narrating it",
        body: "You kept talking as you typed. One pause of about forty seconds at line 7, then you carried on.",
    },
    {
        kind: "edge",
        flex: 2,
        time: "12:41 to 13:20",
        title: "Caught the empty list before running anything",
        body: "You stopped after line 5, said that an empty list would crash, and added the guard on lines 2 and 3 without being asked.",
    },
    {
        kind: "code",
        flex: 7,
        time: "13:20 to 21:05",
        title: "Finished the merge and ran the tests",
        body: "All tests passed on the second run. The first failure was two slots that only touch, which you fixed in one line.",
    },
]

const CODE: [string, string][][] = [
    [["#c4a7ff", "def"], ["", " merge_slots(slots):"]],
    [["", "    "], ["#c4a7ff", "if not"], ["", " slots:"]],
    [["", "        "], ["#c4a7ff", "return"], ["", " []"]],
    [["", "    slots.sort()"]],
    [["", "    out = [slots["], ["#f0b866", "0"], ["", "]]"]],
    [["", "    "], ["#c4a7ff", "for"], ["", " start, end "], ["#c4a7ff", "in"], ["", " slots["], ["#f0b866", "1"], ["", ":]:"]],
    [["", "        "], ["#c4a7ff", "if"], ["", " start <= out[-"], ["#f0b866", "1"], ["", "]["], ["#f0b866", "1"], ["", "]:"]],
]

const BARS = [10, 24, 16, 36, 20, 12, 28, 14, 6]

export default function InterviewHero(props: { startAt: number; radius: number }) {
    const [active, setActive] = useState(
        Math.min(Math.max(props.startAt ?? 3, 0), SEGMENTS.length - 1)
    )
    const seg = SEGMENTS[active]
    const kind = KINDS[seg.kind]

    return (
        <div
            style={{
                width: "100%",
                fontFamily: SANS,
                color: "#21201c",
                background: "#f6f7f9",
                border: "1px solid #e4e3dc",
                borderRadius: props.radius ?? 22,
                overflow: "hidden",
                boxSizing: "border-box",
            }}
        >
            {/* editor and interviewer */}
            <div style={{ display: "flex", background: "#16161b", color: "#e8e8ee" }}>
                <div style={{ flex: "1 1 0", minWidth: 0, padding: "18px 20px", borderRight: "1px solid #2a2a33" }}>
                    <div style={label("#8f8fa0", 10.5)}>merge_slots.py</div>
                    <pre style={{ margin: "10px 0 0", font: `400 12.5px/1.75 ${MONO}`, overflowX: "auto" }}>
                        {CODE.map((line, i) => (
                            <div key={i}>
                                <span style={{ color: "#6f6f80" }}>{i + 1}</span>
                                {"  "}
                                {line.map(([color, text], j) => (
                                    <span key={j} style={color ? { color } : undefined}>
                                        {text}
                                    </span>
                                ))}
                            </div>
                        ))}
                    </pre>
                </div>
                <div style={{ width: 150, flex: "none", padding: "18px 16px", display: "flex", flexDirection: "column", gap: 14 }}>
                    <div style={label("#8f8fa0", 10.5)}>Interviewer</div>
                    <div role="img" aria-label="The interviewer is speaking" style={{ display: "flex", alignItems: "center", gap: 6, height: 36 }}>
                        {BARS.map((h, i) => (
                            <span key={i} style={{ width: 5, height: h, borderRadius: 3, background: "#8fd3b0" }} />
                        ))}
                    </div>
                    <div style={{ fontSize: 12.5, lineHeight: 1.45, color: "#c9c9d4" }}>Speaking. Your mic is on.</div>
                </div>
            </div>

            {/* clock */}
            <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 20px", borderBottom: "1px solid #e6e8ec" }}>
                <span aria-hidden="true" style={{ width: 36, height: 36, borderRadius: "50%", background: "#21201c", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="#fff">
                        <path d="M3 1.5v9l7.5-4.5z" />
                    </svg>
                </span>
                <span style={{ fontFamily: MONO, fontSize: 15, fontVariantNumeric: "tabular-nums" }}>
                    {seg.time.split(" to ")[0]} <span style={{ color: "#6b6a64" }}>/ 40:00</span>
                </span>
            </div>

            {/* timeline */}
            <div style={{ padding: "18px 20px 22px" }}>
                <div style={label("#5d6470", 11)}>Your interview, minute by minute</div>
                <div style={{ display: "flex", gap: 4, height: 34, padding: 4, marginTop: 10, background: "#eceef1", borderRadius: 9, boxSizing: "border-box" }}>
                    {SEGMENTS.map((s, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => setActive(i)}
                            aria-pressed={i === active}
                            aria-label={`${KINDS[s.kind].label}, ${s.time}`}
                            style={{
                                flex: s.flex,
                                minWidth: 0,
                                border: 0,
                                padding: 0,
                                cursor: "pointer",
                                borderRadius: 6,
                                background: KINDS[s.kind].color,
                                opacity: i === active ? 1 : 0.7,
                                outline: i === active ? "2px solid #21201c" : "none",
                                outlineOffset: 1,
                            }}
                        />
                    ))}
                    <div style={{ flex: 6 }} />
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", marginTop: 12, fontSize: 12.5, color: "#3c4350" }}>
                    {(Object.keys(KINDS) as Kind[]).map((k) => (
                        <span key={k}>
                            <span aria-hidden="true" style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: KINDS[k].color, marginRight: 6 }} />
                            {KINDS[k].label}
                        </span>
                    ))}
                </div>

                <div style={{ marginTop: 16, background: "#fff", border: "1px solid #e6e8ec", borderRadius: 12, padding: "16px 18px", minHeight: 132, boxSizing: "border-box" }}>
                    <div style={label(kind.ink, 11)}>{kind.label}</div>
                    <div style={{ fontSize: 16, fontWeight: 600, margin: "8px 0 6px" }}>{seg.title}</div>
                    <div style={{ fontSize: 13.5, lineHeight: 1.5, color: "#3c4350" }}>{seg.body}</div>
                    <div style={{ ...label("#5d6470", 12), marginTop: 10 }}>{seg.time}</div>
                </div>
            </div>
        </div>
    )
}

function label(color: string, size: number) {
    return {
        fontFamily: MONO,
        fontSize: size,
        textTransform: "uppercase" as const,
        letterSpacing: "0.04em",
        color,
    }
}

addPropertyControls(InterviewHero, {
    startAt: {
        type: ControlType.Number,
        title: "Selected part",
        defaultValue: 3,
        min: 0,
        max: 4,
        step: 1,
        displayStepper: true,
    },
    radius: {
        type: ControlType.Number,
        title: "Corner radius",
        defaultValue: 22,
        min: 0,
        max: 40,
    },
})
