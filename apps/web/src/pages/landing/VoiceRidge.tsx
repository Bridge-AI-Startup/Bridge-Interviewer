import { useMemo } from "react"

// A stack of offset voice contours. Each excerpt has its own illustrative silhouette.
function contours(seed: number) {
    return Array.from({length: 38}, (_, row) => {
        const depth = row / 37
        const phase = depth * 4 + seed
        const peak = (x: number, center: number, spread: number) =>
            Math.exp(-(((x - center) / spread) ** 2))
        const line = Array.from({length: 201}, (_, i) => {
            const x = i / 200
            const peaks = 40 * peak(x, .18 + .055 * Math.sin(phase), .068)
                + 107 * peak(x, .42 + .13 * Math.sin(phase * .83), .083)
                + 69 * peak(x, .71 + .08 * Math.cos(phase), .06)
            const detail = Math.sin(x * 72 + phase) * .08 + Math.cos(x * 159 - phase) * .035
            const y = 139 + 51 * depth - Math.sin(Math.PI*x) * peaks * (1 - .68 * depth + detail)
            return (i ? "L" : "M") + i * 3 + " " + y.toFixed(1)
        })
        return line.join("")
    })
}

export function VoiceRidge({ seed }: { seed: number }) {
    const paths = useMemo(() => contours(seed), [seed])
    return (
        <svg className="f-ridge" viewBox="0 0 600 202" aria-hidden="true" fill="none">
            {paths.map((d, i) => (
                <path key={i} d={d} stroke={i === 0 ? "#4036bc" : "#5552b4"}
                    strokeWidth={i === 0 ? 1.6 : .95} opacity={.9 - i * .021} />
            ))}
        </svg>
    )
}
