import { useMemo } from "react"

// The mountain drawing: your interviews stacked up. Across are the six areas a report scores,
// in the app's order. The five heavy lines are five interviews, newest at the back and tallest,
// oldest in front; the fine lines between them only fill the surface in. Every area rises from one
// interview to the next except the weak one, which stays a notch in the ridge, and the notch is
// what gets marked. The scores are an example we wrote, not anyone's results.
const AREAS = ["Understanding", "Approach", "Correctness", "Testing", "Complexity", "Communication"] as const
const NEWEST = [4.1, 3.4, 4.8, 3.9, 3.2, 4.3]
const OLDEST = [2.0, 1.7, 2.3, 1.9, 1.6, 2.1]
const AX = (k: number) => 112 + k * 75.2
const STEPS = 9 // lines per interview: one heavy, eight fine
const ROWS = 4 * STEPS + 1

function surface(weak: number) {
    return Array.from({ length: ROWS }, (_, row) => {
        const depth = row / (ROWS - 1) // 0 is the newest interview, at the back
        const phase = depth * 4 + weak
        const line = Array.from({ length: 201 }, (_, i) => {
            const x = i * 3
            let h = 0
            for (let k = 0; k < AREAS.length; k++) {
                const score = k === weak ? 1.15 + 0.1 * Math.sin(phase * 2) : NEWEST[k]! + (OLDEST[k]! - NEWEST[k]!) * depth
                const drift = 7 * Math.sin(phase * (0.8 + k * 0.13) + k)
                h += score * 25 * Math.exp(-(((x - AX(k) - (k === weak ? 0 : drift)) / 40) ** 2))
            }
            const detail = Math.sin((x / 600) * 72 + phase) * 0.07 + Math.cos((x / 600) * 159 - phase) * 0.03
            const y = 150 + 50 * depth - h * (1 + detail)
            return (i ? "L" : "M") + x + " " + y.toFixed(1)
        })
        return { d: line.join(""), key: row % STEPS === 0, depth }
    })
}

export function InterviewRidge({ weak }: { weak: number }) {
    const rows = useMemo(() => surface(weak), [weak])
    const x = AX(weak)
    return (
        <svg className="f-ridge f-stack" viewBox="0 0 600 250" role="img"
            aria-label={`Five example interviews stacked up. Scores rise in every area except ${AREAS[weak]}, which is marked as the one to work on.`}>
            <rect className="f-dip" x={x - 34} y="96" width="68" height="150" rx="8" />
            <g fill="none">
                {rows.map((r, i) => (
                    <path key={i} d={r.d} stroke="#21201c" strokeWidth={r.key ? 1.5 : 0.8} opacity={r.key ? 0.95 - 0.3 * r.depth : 0.5 - 0.25 * r.depth} />
                ))}
            </g>
            {AREAS.map((name, k) => (
                <text key={name} className={k === weak ? "f-axis on" : "f-axis"} x={AX(k)} y="222" textAnchor="middle">{name}</text>
            ))}
            <text className="f-work" x={x} y="238" textAnchor="middle">Work on</text>
        </svg>
    )
}
