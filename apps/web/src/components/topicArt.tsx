import type { ReactNode } from "react";
import { HOT, box, dot, grid, lines, row, word } from "./art";

// One drawing per topic, for the topic picker on the Problems page. Same hand as `art.tsx`:
// boxed values, ink lines, the accent as a fill. Each shows what the topic is, in 162 by 100.

/** A row of boxed values starting at `x0`. */
const cells = (values: (string | number)[], x0: number, y: number, hot: number[] = [], w = 22, h = 22) =>
  values.map((v, i) => (
    <g key={`${x0}-${y}-${i}`}>
      {box(x0 + i * (w + 4), y, w, h, hot.includes(i))}
      {word(x0 + i * (w + 4) + w / 2, y + h / 2 + 4.5, v, hot.includes(i))}
    </g>
  ));
const pt = (x: number, y: number, hot = false, r = 5) => (
  <circle key={`p${x}-${y}`} cx={x} cy={y} r={r} fill={hot ? HOT : "var(--bg, none)"} stroke="currentColor" strokeOpacity={hot ? 0 : 0.45} />
);
const bars = (heights: number[], hot: number[] = [], w = 18, step = 25) => {
  const x0 = (162 - (heights.length - 1) * step - w) / 2;
  return heights.map((h, i) => (
    <rect key={i} x={x0 + i * step} y={90 - h} width={w} height={h} rx="3" fill={hot.includes(i) ? HOT : "currentColor"} fillOpacity={hot.includes(i) ? 1 : 0.22} />
  ));
};
const slab = (x: number, y: number, w: number, hot = false, h = 14) => (
  <rect key={`s${x}-${y}`} x={x} y={y} width={w} height={h} rx="4" fill={hot ? HOT : "currentColor"} fillOpacity={hot ? 1 : 0.2} />
);
/** An arrowhead pointing right, its tip at x, y. */
const tip = (x: number, y: number, hot = false) => lines(`M${x - 5} ${y - 4}l5 4-5 4`, hot);
const PENTA: [number, number][] = [[81, 14], [130, 46], [111, 88], [51, 88], [32, 46]];
const ring = "M81 14L130 46L111 88L51 88L32 46Z";
const star = "M81 14L111 88L32 46L130 46L51 88Z";

export const TOPIC_OWN: Record<string, ReactNode> = {
  Array: <>{row([4, 1, 7, 3, 9, 2], 38, [2, 3])}</>,
  String: <>{row(["a", "b", "c", "a", "b"], 38, [1, 2, 3])}</>,
  "Hash Table": (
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
    </>
  ),
  "Dynamic Programming": grid(4, 6, [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [2, 3], [3, 3], [3, 4], [3, 5]]),
  Sorting: <>{bars([20, 34, 48, 62, 76], [3])}</>,
  "Depth-First Search": (
    <>
      {lines("M81 16L117 48M117 48L99 82M117 48L137 82M45 48L63 82")}
      {lines("M81 16L45 48L27 82", true)}
      {[[117, 48], [99, 82], [137, 82], [63, 82]].map(([x, y]) => dot(x!, y!))}
      {[[81, 16], [45, 48], [27, 82]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  Math: (
    <>
      {lines("M12 62H150")}
      {lines("M24 56V68M52 56V68M80 56V68M108 56V68M136 56V68")}
      {lines("M24 54C24 24 80 24 80 54M80 54C80 34 108 34 108 54", true)}
      {[[24, "0"], [52, "1"], [80, "2"], [108, "3"], [136, "4"]].map(([x, n]) => word(x as number, 86, n as string))}
    </>
  ),
  Tree: (
    <>
      {lines("M81 18L33 52M81 18V52M81 18L129 52M33 52L19 84M33 52L47 84M129 52V84")}
      {[[33, 52], [81, 52], [129, 52], [19, 84], [47, 84], [129, 84]].map(([x, y]) => dot(x!, y!))}
      {dot(81, 18, true)}
    </>
  ),
  Greedy: (
    <>
      {pt(34, 50, true, 22)}
      {pt(82, 50, false, 15)}
      {pt(116, 50, false, 10)}
      {pt(140, 50, false, 6)}
    </>
  ),
  "Breadth-First Search": (
    <>
      {lines("M81 16L45 48M81 16L117 48M45 48L27 82M45 48L63 82M117 48L99 82M117 48L137 82")}
      {lines("M14 48H148", true)}
      {[[81, 16], [27, 82], [63, 82], [99, 82], [137, 82]].map(([x, y]) => dot(x!, y!))}
      {[[45, 48], [117, 48]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  "Two Pointers": (
    <>
      {row([1, 2, 4, 6, 8, 9], 34, [0, 5])}
      {lines("M14 78l5-7 5 7M138 78l5-7 5 7", true)}
      {lines("M34 76H60M128 76H102")}
      {tip(60, 76)}
      {lines("M107 72l-5 4 5 4")}
    </>
  ),
  Matrix: grid(4, 6, [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 4]]),
  "Binary Search": (
    <>
      {row([1, 3, 4, 6, 8, 9], 38, [3])}
      {lines("M7 72V76H77V72", true)}
    </>
  ),
  "Binary Tree": (
    <>
      {lines("M81 18L45 50M81 18L117 50M45 50L25 82M45 50L65 82M117 50L97 82")}
      {lines("M81 18L117 50L137 82", true)}
      {[[45, 50], [25, 82], [65, 82], [97, 82]].map(([x, y]) => dot(x!, y!))}
      {[[81, 18], [117, 50], [137, 82]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  Stack: (
    <>
      {lines("M48 14V92H114V14")}
      {[66, 44].map((y) => box(54, y, 54, 18, false, y))}
      {box(54, 22, 54, 18, true)}
      {word(81, 35, "top", true)}
    </>
  ),
  "Prefix Sum": (
    <>
      {cells([2, 1, 3, 4], 29, 16)}
      {cells([2, 3, 6, 10], 29, 60, [2])}
      {lines("M40 40V58M66 40V58M92 40V58", true)}
    </>
  ),
  "Sliding Window": (
    <>
      {row([2, 7, 1, 8, 2, 8], 38)}
      <rect x="30" y="34" width="78" height="32" rx="7" fill="none" stroke={HOT} strokeWidth="2" />
      {lines("M116 50h14", true)}
      {tip(132, 50, true)}
    </>
  ),
  "Bit Manipulation": (
    <>
      {row([1, 0, 1, 1, 0, 1], 24)}
      {row([1, 0, 0, 1, 0, 1], 58, [2])}
    </>
  ),
  "Heap (Priority Queue)": (
    <>
      {cells([9], 70, 10, [0])}
      {cells([7, 5], 57, 40)}
      {cells([3, 6, 2], 44, 70)}
    </>
  ),
  "Linked List": (
    <>
      {[8, 50, 92, 134].map((x, i) => box(x, 38, 22, 24, i === 2, x))}
      {lines("M32 50H46M74 50H88M116 50H130")}
      {tip(46, 50)}
      {tip(88, 50)}
      {tip(130, 50)}
    </>
  ),
  Counting: (
    <>
      {lines("M36 28V72M50 28V72M64 28V72M78 28V72M108 28V72M122 28V72")}
      {lines("M28 66L86 34", true)}
    </>
  ),
  Simulation: (
    <>
      {lines("M111 50A30 30 0 1 1 102 29", true)}
      {lines("M102 29l-2-11M102 29l-11 2", true)}
      {pt(81, 50, false, 6)}
      {lines("M81 50V32M81 50L93 57")}
    </>
  ),
  Backtracking: (
    <>
      {lines("M81 16L45 48L27 82M21 74l12 14M33 74l-12 14")}
      {lines("M81 16L117 48V82", true)}
      {dot(45, 48)}
      {[[81, 16], [117, 48], [117, 82]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  Graph: (
    <>
      {lines("M24 28L70 16M70 16L128 34M24 28L46 78M46 78L104 84M128 34L104 84M70 16L46 78")}
      {lines("M24 28L70 16L128 34L104 84", true)}
      {dot(46, 78)}
      {[[24, 28], [70, 16], [128, 34], [104, 84]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  Design: (
    <>
      {box(36, 14, 90, 24, true)}
      {box(36, 46, 42, 38)}
      {box(84, 46, 42, 38)}
      {lines("M46 60H68M46 70H62M94 60H116M94 70H110")}
    </>
  ),
  "Union Find": (
    <>
      <ellipse cx="44" cy="50" rx="30" ry="36" fill="none" stroke="currentColor" strokeOpacity=".3" strokeDasharray="4 4" />
      <ellipse cx="118" cy="50" rx="30" ry="36" fill="none" stroke="currentColor" strokeOpacity=".3" strokeDasharray="4 4" />
      {lines("M44 34V66M118 30L106 68M118 30L132 68")}
      {lines("M44 34L118 30", true)}
      {[[44, 66], [106, 68], [132, 68]].map(([x, y]) => dot(x!, y!))}
      {[[44, 34], [118, 30]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  "Monotonic Stack": <>{bars([72, 56, 40, 24, 64], [4])}</>,
  Recursion: (
    <>
      {[0, 1, 2].map((i) => (
        <rect key={i} x={37 + i * 14} y={6 + i * 14} width={88 - i * 28} height={88 - i * 28} rx="8" fill="none" stroke="currentColor" strokeOpacity=".3" />
      ))}
      <rect x="79" y="48" width="4" height="4" rx="2" fill="none" />
      {box(73, 42, 16, 16, true)}
    </>
  ),
  "Divide and Conquer": (
    <>
      {slab(31, 10, 100)}
      {slab(31, 43, 46)}
      {slab(85, 43, 46)}
      {slab(31, 76, 19)}
      {slab(58, 76, 19, true)}
      {slab(85, 76, 19)}
      {slab(112, 76, 19)}
      {lines("M54 26V41M108 26V41M40 59V74M68 59V74M94 59V74M122 59V74")}
    </>
  ),
  "Binary Search Tree": (
    <>
      {lines("M81 34L45 62M81 34L117 62")}
      {cells([5], 70, 12)}
      {cells([3], 34, 62)}
      {cells([8], 106, 62, [0])}
    </>
  ),
  Queue: (
    <>
      {lines("M12 32H124M12 68H124")}
      {cells(["c", "b"], 22, 39)}
      {cells(["a"], 88, 39, [0])}
      {lines("M130 50h16", true)}
      {tip(150, 50, true)}
    </>
  ),
  Trie: (
    <>
      {lines("M81 14L45 30M81 14L117 30M45 50V54M45 74V78M117 50V54")}
      {pt(81, 12)}
      {cells(["c"], 35, 30, [0], 20, 20)}
      {cells(["a"], 35, 54, [0], 20, 20)}
      {cells(["t"], 35, 78, [0], 20, 20)}
      {cells(["d"], 107, 30, [], 20, 20)}
      {cells(["o"], 107, 54, [], 20, 20)}
    </>
  ),
  "Graph Theory": (
    <>
      {lines(ring)}
      {lines(star)}
      {PENTA.map(([x, y], i) => dot(x, y, i === 0))}
    </>
  ),
  "Topological Sort": (
    <>
      {lines("M34 60H52M72 60H90M110 60H128")}
      {tip(52, 60)}
      {tip(90, 60)}
      {tip(128, 60)}
      {lines("M24 50C40 14 84 14 100 50M62 50C78 24 122 24 138 50", true)}
      {[[62, 60], [100, 60], [138, 60]].map(([x, y]) => dot(x!, y!))}
      {dot(24, 60, true)}
    </>
  ),
  Memoization: (
    <>
      {cells([1, 1, 2, 3, 5], 18, 48, [4])}
      {lines("M81 46C81 24 133 24 133 46M107 46C107 34 133 34 133 46", true)}
    </>
  ),
  Enumeration: (
    <>
      {[16, 43, 70].map((y, i) => (
        <g key={y}>
          {box(30, y, 14, 14, i === 1)}
          {lines(`M54 ${y + 7}H132`, i === 1)}
        </g>
      ))}
    </>
  ),
  "Bitmask DP": (
    <>
      {cells([1, 0, 1, 1], 29, 12, [0, 2, 3])}
      {cells([0, 1, 1, 0], 29, 66, [1, 2])}
      {lines("M81 38V62")}
      {lines("M76 56l5 6 5-6")}
    </>
  ),
  "String Matching": (
    <>
      {cells(["a", "b", "c", "a", "b", "c"], 4, 18)}
      {cells(["c", "a", "b"], 56, 60, [0, 1, 2])}
      {lines("M67 42V58M93 42V58M119 42V58", true)}
    </>
  ),
  "Binary Indexed Tree": (
    <>
      {slab(20, 10, 122)}
      {slab(20, 32, 58, true)}
      {slab(20, 54, 26)}
      {slab(84, 54, 26)}
      {[20, 52, 84, 116].map((x) => slab(x, 76, 10))}
    </>
  ),
  Combinatorics: (
    <>
      {[[81, 16], [66, 40], [96, 40], [51, 64], [111, 64], [36, 88], [66, 88], [96, 88], [126, 88]].map(([x, y]) => pt(x!, y!, false, 7))}
      {pt(81, 64, true, 7)}
    </>
  ),
  "Monotonic Queue": (
    <>
      {bars([30, 46, 72, 40, 22], [2])}
      <rect x="47" y="10" width="68" height="84" rx="8" fill="none" stroke="currentColor" strokeOpacity=".35" strokeDasharray="4 4" />
    </>
  ),
  "Segment Tree": (
    <>
      {slab(20, 12, 122, false, 18)}
      {slab(20, 41, 59, false, 18)}
      {slab(83, 41, 59, true, 18)}
      {[20, 51.5, 83, 114.5].map((x, i) => slab(x, 70, 27.5, i === 2, 18))}
    </>
  ),
  "Shortest Path": (
    <>
      {lines("M20 52L56 84L106 84L142 52")}
      {lines("M20 52L81 18L142 52", true)}
      {[[56, 84], [106, 84]].map(([x, y]) => dot(x!, y!))}
      {[[20, 52], [81, 18], [142, 52]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  "Hash Function": (
    <>
      {box(8, 38, 40, 24)}
      {word(28, 54, "key")}
      {lines("M52 50H64M98 50H106")}
      {pt(81, 50, false, 15)}
      {word(81, 54.5, "#")}
      {tip(110, 50)}
      {box(114, 38, 40, 24, true)}
      {word(134, 54, 42, true)}
    </>
  ),
  "Number Theory": <>{row([2, 3, 4, 5, 6, 7], 38, [0, 1, 3, 5])}</>,
  "Ordered Set": (
    <>
      {row([1, 3, 7, 9], 30)}
      {lines("M30 76H126", true)}
      {tip(130, 76, true)}
    </>
  ),
  "Bucket Sort": (
    <>
      {[16, 61, 106].map((x) => lines(`M${x} 34V86H${x + 40}V34`))}
      {[[28, 76], [44, 76], [36, 62], [126, 76]].map(([x, y]) => pt(x!, y!, false, 7))}
      {[[73, 76], [89, 76]].map(([x, y]) => pt(x!, y!, true, 7))}
    </>
  ),
  "Data Stream": (
    <>
      {lines("M6 50H98")}
      {tip(102, 50)}
      {[[20, 50], [46, 50], [72, 50]].map(([x, y]) => pt(x!, y!, false, 7))}
      {box(108, 32, 44, 36, true)}
    </>
  ),
  "Game Theory": (
    <>
      {lines("M64 14V86M98 14V86M30 38H132M30 62H132")}
      {lines("M73 42l16 16M89 42l-16 16", true)}
      {pt(47, 26, false, 8)}
      {pt(115, 74, false, 8)}
    </>
  ),
  Geometry: (
    <>
      {lines("M26 86L81 14L136 86Z")}
      <circle cx="81" cy="62" r="22" fill="none" stroke={HOT} strokeWidth="2" />
    </>
  ),
  "Merge Sort": (
    <>
      {cells([1, 4], 16, 12)}
      {cells([2, 3], 98, 12)}
      {lines("M40 38L62 60M122 38L100 60")}
      {cells([1, 2, 3, 4], 29, 64, [0, 1, 2, 3])}
    </>
  ),
  "Counting Sort": (
    <>
      {[[0, 1], [1, 3], [2, 2], [3, 1]].flatMap(([c, n]) => Array.from({ length: n! }, (_, k) => box(35 + c! * 24, 70 - k * 20, 18, 16, c === 1, `${c}-${k}`)))}
      {lines("M28 92H134")}
    </>
  ),
  "Doubly-Linked List": (
    <>
      {[14, 70, 126].map((x, i) => box(x, 38, 22, 24, i === 1, x))}
      {lines("M40 44H64M96 44H120M66 56H42M122 56H98")}
      {tip(66, 44)}
      {tip(122, 44)}
      {lines("M45 52l-5 4 5 4M101 52l-5 4 5 4")}
    </>
  ),
  Interactive: (
    <>
      <path d="M14 14H84V46H34L22 58V46H14Z" fill="none" stroke="currentColor" strokeOpacity=".3" />
      {word(49, 35, "?")}
      <path d="M78 52H148V84H140V94L128 84H78Z" fill={HOT} />
      {word(113, 73, "yes", true)}
    </>
  ),
  Quickselect: (
    <>
      {bars([40, 70, 26, 54, 80, 32], [3], 14, 22)}
      {lines("M14 36H148", true)}
    </>
  ),
  Randomized: (
    <>
      <rect x="49" y="18" width="64" height="64" rx="12" fill="none" stroke="currentColor" strokeOpacity=".3" />
      {[[65, 34], [97, 34], [65, 66], [97, 66]].map(([x, y]) => pt(x!, y!, false, 5))}
      {pt(81, 50, true, 6)}
    </>
  ),
  "Rolling Hash": (
    <>
      {row(["a", "b", "c", "d", "e"], 22)}
      <rect x="40" y="18" width="82" height="32" rx="7" fill="none" stroke={HOT} strokeWidth="2" />
      {lines("M81 52V62")}
      {box(61, 64, 40, 24, true)}
      {word(81, 80, "#7", true)}
    </>
  ),
  Brainteaser: (
    <>
      <path d="M69 64C58 56 56 44 58 38A23 23 0 0 1 104 38C106 44 104 56 93 64Z" fill={HOT} />
      {lines("M70 72H92M73 80H89M77 88H85")}
      {lines("M81 4V10M42 20l5 4M120 20l-5 4M32 46h6M124 46h6")}
    </>
  ),
  Iterator: (
    <>
      {row(["a", "b", "c", "d"], 28, [1])}
      {lines("M68 66V76H94V66", true)}
      {lines("M89 71l5-6 5 6", true)}
      {word(81, 94, "next")}
    </>
  ),
  "Minimum Spanning Tree": (
    <>
      {lines(ring)}
      {lines(star)}
      {lines("M51 88L32 46L81 14L130 46L111 88", true)}
      {PENTA.map(([x, y]) => dot(x, y, true))}
    </>
  ),
  "Radix Sort": (
    <>
      {[[1, 7, 0], [0, 4, 5], [0, 7, 5]].map((digits, r) => cells(digits, 46, 10 + r * 28, [2], 20, 22))}
    </>
  ),
  "Sweep Line": (
    <>
      {slab(16, 18, 66, false, 8)}
      {slab(48, 38, 84, false, 8)}
      {slab(28, 58, 40, false, 8)}
      {slab(92, 78, 52, false, 8)}
      {lines("M60 8V94", true)}
    </>
  ),
  "Algorithm X": grid(4, 5, [[0, 0], [0, 3], [2, 1], [2, 4], [3, 2]]),
  "Bracket Sequences": <>{row(["(", "(", ")", ")", "(", ")"], 38, [1, 2])}</>,
  "Dancing Links": (
    <>
      {lines("M20 30H142M20 70H142M40 12V88M81 12V88M122 12V88")}
      {lines("M40 30H81V70", true)}
      {[[40, 70], [122, 30], [122, 70]].map(([x, y]) => dot(x!, y!))}
      {[[40, 30], [81, 30], [81, 70]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
  "Directed Acyclic Graph": (
    <>
      {lines("M24 50L74 22M24 50L74 78M74 22L132 50M74 78L132 50M74 22V78")}
      {lines("M61 24l9 0-4 8M61 76l9 0-4-8M118 38l9 9-12 1M118 62l9-9-12-1")}
      {[[24, 50], [74, 22], [74, 78]].map(([x, y]) => dot(x!, y!))}
      {dot(132, 50, true)}
    </>
  ),
  "Eulerian Circuit": (
    <>
      {lines("M30 22L132 78V22L30 78Z", true)}
      {[[30, 22], [132, 78], [132, 22], [30, 78]].map(([x, y]) => dot(x!, y!))}
      {dot(81, 50, true)}
    </>
  ),
  "Probability and Statistics": (
    <>
      {lines("M10 86H152")}
      {lines("M12 84C48 84 56 16 81 16C106 16 114 84 150 84")}
      {lines("M81 16V86", true)}
    </>
  ),
  "Strongly Connected Component": (
    <>
      {lines("M100 50H140")}
      {lines("M62 18L26 78H98Z", true)}
      {dot(140, 50)}
      {[[62, 18], [26, 78], [98, 78]].map(([x, y]) => dot(x!, y!, true))}
    </>
  ),
};
