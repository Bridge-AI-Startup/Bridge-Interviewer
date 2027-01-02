import type { ProblemSummary } from "@interviewer/shared";
import type { CSSProperties, ReactNode } from "react";
import { ART } from "@/pages/landing/Landing";

// Small line drawings in the landing page's hand: boxed values, ink lines, the accent as a fill.
// A problem the landing page drew gets its own picture. Any other gets the picture of its topic,
// which shows the kind of problem it is and nothing about its answer.
const HOT = "var(--ah)";
const box = (x: number, y: number, w: number, h: number, hot = false, key?: string | number) => (
  <rect key={key ?? `${x}-${y}`} x={x} y={y} width={w} height={h} rx="4" fill={hot ? HOT : "none"} stroke="currentColor" strokeOpacity={hot ? 0 : 0.3} />
);
const word = (x: number, y: number, text: string | number, hot = false) => (
  <text key={`t${x}-${y}`} x={x} y={y} textAnchor="middle" fontSize="12" fill={hot ? "var(--at)" : "currentColor"}>
    {text}
  </text>
);
/** A row of boxed values centred in the picture. */
function row(values: (string | number)[], y: number, hot: number[] = []) {
  const w = 22, gap = 4;
  const x0 = (162 - values.length * w - (values.length - 1) * gap) / 2;
  return values.map((v, i) => (
    <g key={i}>
      {box(x0 + i * (w + gap), y, w, 24, hot.includes(i))}
      {word(x0 + i * (w + gap) + w / 2, y + 16.5, v, hot.includes(i))}
    </g>
  ));
}
const dot = (x: number, y: number, hot = false) => (
  <circle key={`d${x}-${y}`} cx={x} cy={y} r="8" fill={hot ? HOT : "var(--bg, none)"} stroke="currentColor" strokeOpacity={hot ? 0 : 0.45} />
);
const lines = (d: string, hot = false) => <path d={d} fill="none" stroke={hot ? HOT : "currentColor"} strokeOpacity={hot ? 1 : 0.3} strokeWidth={hot ? 2 : 1.2} />;
const grid = (rows: number, cols: number, hot: [number, number][]) => {
  const s = 17, gap = 3;
  const x0 = (162 - cols * s - (cols - 1) * gap) / 2, y0 = (100 - rows * s - (rows - 1) * gap) / 2;
  return Array.from({ length: rows * cols }, (_, n) => {
    const r = Math.floor(n / cols), c = n % cols;
    return box(x0 + c * (s + gap), y0 + r * (s + gap), s, s, hot.some(([a, b]) => a === r && b === c), n);
  });
};

const TOPIC_ART: [RegExp, ReactNode][] = [
  [
    /tree|heap|trie/i,
    <>
      {lines("M81 18L45 50M81 18L117 50M45 50L25 82M45 50L65 82M117 50L97 82")}
      {lines("M81 18L117 50L137 82", true)}
      {[[45, 50], [25, 82], [65, 82], [97, 82]].map(([x, y]) => dot(x!, y!))}
      {[[81, 18], [117, 50], [137, 82]].map(([x, y]) => dot(x!, y!, true))}
    </>,
  ],
  [
    /graph|search|union|topolog/i,
    <>
      {lines("M24 28L70 16M70 16L128 34M24 28L46 78M46 78L104 84M128 34L104 84M70 16L46 78")}
      {lines("M24 28L70 16L128 34L104 84", true)}
      {[[46, 78]].map(([x, y]) => dot(x!, y!))}
      {[[24, 28], [70, 16], [128, 34], [104, 84]].map(([x, y]) => dot(x!, y!, true))}
    </>,
  ],
  [
    /linked/i,
    <>
      {[8, 50, 92, 134].map((x, i) => box(x, 38, 22, 24, i === 2, x))}
      {lines("M32 50H46M74 50H88M116 50H130")}
      {lines("M42 46l4 4-4 4M84 46l4 4-4 4M126 46l4 4-4 4")}
    </>,
  ],
  [
    /stack|queue/i,
    <>
      {lines("M48 14V92H114V14")}
      {[66, 44].map((y) => box(54, y, 54, 18, false, y))}
      {box(54, 22, 54, 18, true)}
      {word(81, 35, "top", true)}
    </>,
  ],
  [/matrix/i, grid(4, 6, [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 4]])],
  [/dynamic|memo/i, grid(4, 6, [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3], [3, 4], [3, 5]])],
  [
    /binary search/i,
    <>
      {row([1, 3, 4, 6, 8, 9], 38, [3])}
      {lines("M7 72V76H77V72", true)}
    </>,
  ],
  [
    /two pointers|sliding|window/i,
    <>
      {row([2, 7, 1, 8, 2, 8], 38)}
      <rect x="30" y="34" width="78" height="32" rx="7" fill="none" stroke={HOT} strokeWidth="2" />
      {lines("M34 80l5-6 5 6M96 80l5-6 5 6", true)}
    </>,
  ],
  [
    /hash|design/i,
    <>
      {["a", "b", "c"].map((k, i) => (
        <g key={k}>
          {box(14, 12 + i * 28, 26, 20)}
          {word(27, 26 + i * 28, k)}
          {box(108, 12 + i * 28, 40, 20, i === 1)}
          {word(128, 26 + i * 28, [3, 1, 2][i]!, i === 1)}
        </g>
      ))}
      {lines("M40 22H108M40 78H108")}
      {lines("M40 50H108", true)}
    </>,
  ],
  [
    /sort|greedy|interval/i,
    <>
      {[20, 34, 48, 62, 76].map((h, i) => (
        <rect key={i} x={22 + i * 25} y={92 - h} width="18" height={h} rx="3" fill={i === 3 ? HOT : "currentColor"} fillOpacity={i === 3 ? 1 : 0.22} />
      ))}
    </>,
  ],
  [
    /math|number|bit|geometry|count/i,
    <>
      {lines("M12 62H150")}
      {lines("M24 56V68M52 56V68M80 56V68M108 56V68M136 56V68")}
      {lines("M24 54C24 24 80 24 80 54M80 54C80 34 108 34 108 54", true)}
      {[[24, "0"], [52, "1"], [80, "2"], [108, "3"], [136, "4"]].map(([x, n]) => word(x as number, 86, n as string))}
    </>,
  ],
  [
    /string/i,
    <>
      {row(["a", "b", "c", "a", "b"], 38, [1, 2, 3])}
    </>,
  ],
];
const FALLBACK = <>{row([4, 1, 7, 3, 9, 2], 38, [2, 3])}</>;
const VARS = { "--ah": "#dff23c", "--at": "#21201c" } as CSSProperties;
const FRAME = "font-mono [&_svg]:block [&_svg]:h-auto [&_svg]:w-full [&_svg]:overflow-visible";

/** Which drawing a topic gets, as a number, or -1 for the plain row of values. Two topics with the same number look the same. */
// eslint-disable-next-line react-refresh/only-export-components
export const topicArtKind = (topic: string) => TOPIC_ART.findIndex(([test]) => test.test(topic));

/** The drawing for a topic by itself, for the topic picker. */
export function TopicArt({ topic, className }: { topic: string; className?: string }) {
  return (
    <div className={`${FRAME} ${className ?? ""}`} style={VARS}>
      <svg viewBox="0 0 162 100" aria-hidden="true">
        {TOPIC_ART[topicArtKind(topic)]?.[1] ?? FALLBACK}
      </svg>
    </div>
  );
}

/** The picture for a problem's card. It takes its ink from the text colour, its fill from `--ah`, and `--bg` is the card behind it. */
export function ProblemArt({ problem, className }: { problem: ProblemSummary; className?: string }) {
  const own = ART[problem.title];
  // The first topic that has a picture wins, so the picture agrees with the topics the card lists first.
  const byTopic = problem.topics.map((topic) => TOPIC_ART.find(([test]) => test.test(topic))).find(Boolean)?.[1];
  const drawn = own ?? (
    <svg viewBox="0 0 162 100" aria-hidden="true">
      {byTopic ?? FALLBACK}
    </svg>
  );
  return (
    <div className={`${FRAME} ${className ?? ""}`} style={VARS}>
      {drawn}
    </div>
  );
}
