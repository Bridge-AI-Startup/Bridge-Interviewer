import { MemoryPreview, ReportNote } from "./MemoryPreview"
import { Roadmap } from "./Roadmap"
// The landing page at "/". Live shader backdrops, a scroll-driven hero,
// a section the scroll drives, the clickable walkthrough, and a shelf of real
// problems. Every Start button opens a real coding interview.
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { CODE, hl, reduced } from "./code";
import { useStart, type Start } from "./useStart";
import { FOUNDERS, FOUNDERS_LINE } from "./founders"
import "./hero-visual.css";

// The launch video stands where the scroll demo was.
import { BW_CSS, Line } from "./Walkthrough";

/* ------------------------------------------------------------------ */
/* Smooth scrolling: the wheel sets a target and the page eases to it. */
/* Off for touch screens and for people who ask for reduced motion.    */
/* ------------------------------------------------------------------ */

let smoothTo = (y: number) => window.scrollTo({ top: y, behavior: "smooth" })
let jumpTo = (y: number) => window.scrollTo(0, y)

function useSmoothScroll() {
    useEffect(() => {
        if (reduced() || window.matchMedia("(pointer: coarse)").matches) return
        let target = window.scrollY, cur = target, raf = 0, running = false
        const clamp = (y: number) => Math.max(0, Math.min(document.documentElement.scrollHeight - window.innerHeight, y))
        let last = 0
        const tick = (now: number) => {
            // eased by elapsed time, so it feels the same at 60 and 120 frames a second
            const dt = last ? Math.min(100, now - last) : 16
            last = now
            cur += (target - cur) * (1 - Math.exp(-dt / 170))
            if (Math.abs(target - cur) < 0.4) {
                cur = target
                running = false
            }
            window.scrollTo(0, cur)
            if (running) raf = requestAnimationFrame(tick)
        }
        const kick = () => {
            if (running) return
            running = true
            last = 0
            raf = requestAnimationFrame(tick)
        }
        const wheel = (e: WheelEvent) => {
            // leave pinch-zoom and sideways swipes (the problem shelf) alone
            if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
            e.preventDefault()
            target = clamp(target + (e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY))
            kick()
        }
        // keyboard, scrollbar and find-in-page still move the page themselves
        const sync = () => {
            if (!running) target = cur = window.scrollY
        }
        const click = (e: MouseEvent) => {
            const a = (e.target as HTMLElement).closest('a[href^="#"]')
            const el = a && document.querySelector(a.getAttribute("href")!)
            if (!el) return
            e.preventDefault()
            smoothTo(el.id === "top" ? 0 : el.getBoundingClientRect().top + window.scrollY - 76)
        }
        smoothTo = (y) => {
            target = clamp(y)
            kick()
        }
        jumpTo = (y) => {
            cancelAnimationFrame(raf)
            running = false
            target = cur = clamp(y)
            window.scrollTo(0, cur)
        }
        window.addEventListener("wheel", wheel, { passive: false })
        window.addEventListener("scroll", sync, { passive: true })
        document.addEventListener("click", click)
        return () => {
            cancelAnimationFrame(raf)
            window.removeEventListener("wheel", wheel)
            window.removeEventListener("scroll", sync)
            document.removeEventListener("click", click)
        }
    }, [])
}

/* ------------------------------------------------------------------ */
/* Live backdrops. One fragment shader, four looks:                    */
/* 0 grey-violet fog, 1 dusk mountains, 2 dark swirl, 3 pale foothills */
/* Top to bottom the page goes down: cloud, mountains, the valley      */
/* under them, then underground. All four share one violet family.     */
/* ------------------------------------------------------------------ */

const FRAG = `
precision highp float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform float mode; uniform float s;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.02+vec2(3.1,1.7);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/r; vec2 p=uv; p.x*=r.x/r.y;
  vec3 c;
  if(mode>.5&&mode<1.5){
    vec3 top=mix(vec3(.80,.72,.90),vec3(.56,.56,.82),s);
    vec3 low=mix(vec3(.97,.74,.80),vec3(.90,.66,.80),s);
    vec3 sky=mix(low,top,smoothstep(.40,1.,uv.y));
    c=sky;
    for(int i=0;i<5;i++){
      float fi=float(i);
      float base=.64-fi*.125;
      float x=p.x*(1.1+fi*.45)+fi*7.3+t*.006*(fi+1.)+(m.x*.04+s*.35)*(fi+1.);
      float ridge=base+(fbm(vec2(x,fi*3.))-.5)*(.34-fi*.035);
      vec3 lc=mix(vec3(.70,.62,.88),vec3(.06,.11,.40),fi/4.);
      lc=mix(lc,sky,.30*smoothstep(ridge-.22,ridge,uv.y)*(1.-fi/5.));
      c=mix(c,lc,smoothstep(ridge+.003,ridge-.003,uv.y));
    }
  } else if(mode>2.5){
    // the valley under the mountains: the same ridges, pale, low and far off in dusk haze
    vec3 sky=mix(vec3(.975,.89,.885),vec3(.90,.87,.945),smoothstep(.18,.95,uv.y));
    float mist=fbm(p*1.4+vec2(t*.012,t*.008));
    c=mix(sky,vec3(.955,.93,.965),mist*.35);
    for(int i=0;i<4;i++){
      float fi=float(i);
      float base=.40-fi*.105;
      float x=p.x*(.9+fi*.4)+fi*5.1+t*.004*(fi+1.)+m.x*.03*(fi+1.);
      float ridge=base+(fbm(vec2(x,fi*3.+9.))-.5)*(.24-fi*.03);
      vec3 lc=mix(vec3(.885,.845,.935),vec3(.735,.70,.885),fi/3.);
      lc=mix(lc,sky,.55*smoothstep(ridge-.20,ridge,uv.y));
      c=mix(c,lc,smoothstep(ridge+.004,ridge-.004,uv.y));
    }
  } else {
    vec2 q=p*1.5+m*.18;
    float w=fbm(q+vec2(t*.030,t*.020));
    float f=fbm(q*1.3+w*1.7+vec2(-t*.020,t*.016));
    if(mode<.5){
      c=mix(vec3(.53,.53,.66),vec3(.85,.84,.91),smoothstep(.22,.78,f));
      c=mix(c,vec3(.69,.68,.80),w*.45);
    } else {
      c=mix(vec3(.085,.085,.08),vec3(.15,.19,.19),f);
      float band=smoothstep(.44,.58,f)*smoothstep(.74,.58,f);
      c+=vec3(.80,.48,.58)*pow(band,4.)*.32+vec3(.30,.58,.58)*pow(w,3.)*.45;
    }
  }
  c+=(h(gl_FragCoord.xy+fract(t))-.5)*.035;
  gl_FragColor=vec4(c,1.);
}`

export function Shader({ mode, scroll }: { mode: number; scroll?: MutableRefObject<number> }) {
    const ref = useRef<HTMLCanvasElement>(null)
    useEffect(() => {
        const cv = ref.current!
        const gl = cv.getContext("webgl", { antialias: false, alpha: false })
        if (!gl) return
        const sh = (type: number, src: string) => {
            const o = gl.createShader(type)!
            gl.shaderSource(o, src)
            gl.compileShader(o)
            return o
        }
        const pr = gl.createProgram()!
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"))
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG))
        gl.linkProgram(pr)
        gl.useProgram(pr)
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        gl.enableVertexAttribArray(0)
        gl.bindAttribLocation(pr, 0, "a")
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
        const U = (n: string) => gl.getUniformLocation(pr, n)
        const ur = U("r"), ut = U("t"), um = U("m"), us = U("s")
        gl.uniform1f(U("mode"), mode)

        // fog is soft, so it can render small; the mountains need sharp ridges
        const dpr = mode === 1 ? Math.min(window.devicePixelRatio || 1, 2) : 1
        let raf = 0, visible = false, mx = 0, my = 0, tx = 0, ty = 0
        const t0 = performance.now() - mode * 40000
        const draw = () => {
            const b = cv.getBoundingClientRect()
            const w = Math.max(1, (b.width * dpr) | 0), hgt = Math.max(1, (b.height * dpr) | 0)
            if (cv.width !== w || cv.height !== hgt) {
                cv.width = w
                cv.height = hgt
                gl.viewport(0, 0, w, hgt)
            }
            mx += (tx - mx) * 0.04
            my += (ty - my) * 0.04
            gl.uniform2f(ur, w, hgt)
            gl.uniform1f(ut, (performance.now() - t0) / 1000)
            gl.uniform2f(um, mx, -my)
            gl.uniform1f(us, scroll ? scroll.current : 0)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            if (visible && !reduced()) raf = requestAnimationFrame(draw)
        }
        const io = new IntersectionObserver((es) => {
            visible = !!es[0]?.isIntersecting
            cancelAnimationFrame(raf)
            if (visible) raf = requestAnimationFrame(draw)
        })
        io.observe(cv)
        const move = (e: PointerEvent) => {
            if (!visible) return
            const b = cv.getBoundingClientRect()
            tx = (e.clientX - b.left) / b.width - 0.5
            ty = (e.clientY - b.top) / b.height - 0.5
        }
        window.addEventListener("pointermove", move)
        draw()
        return () => {
            cancelAnimationFrame(raf)
            io.disconnect()
            window.removeEventListener("pointermove", move)
        }
    }, [mode, scroll])
    return <canvas ref={ref} className={"s-shader s-shader" + mode} aria-hidden />
}

/* ------------------------------------------------------------------ */
// The hero exchange advances and rewinds with the scroll position.
const H_Q = "Look at line 7. What if one booking ends at 3 and the next starts at 3?"
const H_A = "They touch, so they should merge. Less than or equal."

function HeroExchange({ progress }: { progress: number }) {
    // Keep both ends readable while the card moves into position.
    const p = progress < 20 ? 1 : progress < 32 ? 2 : progress < 60 ? 3 : progress < 80 ? 4 : 5
    const a = Math.round(H_A.length * Math.max(0, Math.min(1, (progress - 32) / 28)))
    const ran = Math.max(0, Math.min(3, Math.floor((progress - 57) / 5)))
    const fixed = p >= 3
    const speaking = p === 1 || p === 3
    const clock = p < 3 ? "12:44" : p < 5 ? "12:58" : "19:40"

    return (
        <div className="bw-root" data-hero data-fixed={fixed}>
            <div className="bw-frame h-frame">
                <div className="bw-room">
                    <div className="bw-bar">
                        <span className="bw-dot" />
                        <span className="bw-name">Merge Intervals</span>
                        <span className="bw-label">Medium · Python</span>
                        <span className="bw-clock">{clock}</span>
                    </div>
                    <div className="h-body">
                        <div className="h-left">
                            <div className="bw-editor">
                                {CODE.map((l, i) => (
                                    <div
                                        key={i}
                                        className={
                                            "bw-ln in" + (i === 6 ? (fixed ? " ok" : " hot") : "")
                                        }
                                    >
                                        <span className="bw-no">{i + 1}</span>
                                        <span className="bw-src">
                                            {i === 6 ? (
                                                <>
                                                    {hl("        if start ")}
                                                    <span className={fixed ? "bw-fixed" : ""}>{fixed ? "<=" : "<"}</span>
                                                    {hl(" last[1]:")}
                                                </>
                                            ) : (
                                                hl(l)
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="bw-tests">
                                <span className="bw-label">Tests</span>
                                <div className="bw-testlist">
                                    {["overlap", "touching", "sorted"].map((name, i) => (
                                        <span key={name} className={"bw-test" + (i < ran ? " pass" : "")}>
                                            <i />
                                            {name}
                                        </span>
                                    ))}
                                </div>
                                {ran >= 3 && <span className="bw-result pass">3 of 3 passed</span>}
                            </div>
                        </div>
                        <div className="h-right">
                            <div className="h-voice">
                                <span className="bw-label">{speaking ? (p === 1 ? "Interviewer speaking" : "You are speaking") : "Listening"}</span>
                                <div className={"h-bars" + (speaking ? " on" : "") + (p === 3 ? " you" : "")}>
                                    {Array.from({ length: 34 }, (_, i) => (
                                        <i key={i} style={{ animationDelay: -((i * 137) % 900) + "ms" }} />
                                    ))}
                                </div>
                            </div>
                            <div className="h-lines">
                                <p className={"ice-question" + (p >= 3 ? " past" : "")}>{H_Q}</p>
                                {p >= 3 && (
                                    <Line
                                        who="You"
                                        t="12:58"
                                        text={H_A.slice(0, a)}
                                    />
                                )}
                                {p === 5 && (
                                    <div className="h-report">
                                        <div className="bw-rowhead">
                                            <span className="bw-area">From your report</span>
                                            <span className="bw-score mid">3/5</span>
                                        </div>
                                        <p>Missed bookings that touch. Fixed it as soon as it was asked about.</p>
                                        <div className="bw-cite">
                                            <span>12:58</span> “They touch, so they should merge.”
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

/* ------------------------------------------------------------------ */
/* A shelf of real problems you can drag                               */
/* ------------------------------------------------------------------ */

// Every card is one of the collected problems in data/problems/generated (the file is named by the
// id), or the follow-up saved with it: the title, level, function name and example are that file's.
// The line is our own short wording, not the problem's text. A click starts the problem by its id,
// so the server must have the collected problems loaded (`npm run load:problems -w @interviewer/server`).
// title, level, function, the id of the problem a click starts (a follow-up starts its parent),
// the line, the example's arguments, its answer
const PROBLEMS: [string, string, string, string, string, string, string][] = [
    ["Two Sum", "Easy", "twoSum", "two-sum", "Find the two positions whose values add up to the target.", "[3, 4, 5, 6], 7", "[0, 1]"],
    ["Count Pair Sums", "Follow-up", "countPairSums", "two-sum", "Count every pair whose sum lands inside a range, not one exact pair.", "[1, 1, 2, 3], 3, 4", "4"],
    ["Merge Intervals", "Medium", "merge", "merge-intervals", "Merge every set of intervals that overlap.", "[[1, 3], [1, 5], [6, 7]]", "[[1, 5], [6, 7]]"],
    ["Meeting Rooms II", "Medium", "minMeetingRooms", "meeting-rooms-ii", "How many rooms do these meetings need?", "[(0, 40), (5, 10), (15, 20)]", "2"],
    ["Trapping Rain Water", "Hard", "trap", "trapping-rain-water", "How much water do the bars hold after rain?", "[0, 2, 0, 3, 1, 0, 1, 3, 2, 1]", "9"],
    ["Valid Parentheses", "Easy", "isValid", "valid-parentheses", "Is every bracket closed by the same kind, in the right order?", "'([{}])'", "True"],
    ["Longest Valid Bracket Substring", "Follow-up", "longestValidBrackets", "valid-parentheses", "Find the longest stretch of the string that is valid.", "'([{}]'", "4"],
    ["Group Anagrams", "Medium", "groupAnagrams", "group-anagrams", "Put words that are anagrams of each other in one group.", "['act', 'pots', 'tops', 'cat', 'stop', 'hat']", "[['hat'], ['act', 'cat'], ['stop', 'pots', 'tops']]"],
    ["Find All Anagrams in a String", "Medium", "findAnagrams", "find-all-anagrams-in-a-string", "Find every place an anagram of p starts inside s.", "'baca', 'ac'", "[1, 2]"],
    ["Max Consecutive Ones", "Easy", "findMaxConsecutiveOnes", "max-consecutive-ones", "How long is the longest run of ones?", "[1, 1, 0, 1, 1, 1]", "3"],
    ["Longest Run After Flips", "Follow-up", "findMaxConsecutiveOnesWithFlips", "max-consecutive-ones", "You may flip up to k zeros first.", "[1, 1, 0, 1, 0, 1, 1], 1", "4"],
    ["Minimum Window Substring", "Hard", "minWindow", "minimum-window-substring", "Find the shortest part of s that holds every character of t.", "'OUZODYXAZV', 'XYZ'", "'YXAZ'"],
    ["Count Anagram Covers", "Follow-up", "countAnagramCovers", "find-all-anagrams-in-a-string", "Count every stretch that covers p, extra letters allowed.", "'baca', 'ac'", "5"],
    ["Longest Substring Without Repeating Characters", "Medium", "lengthOfLongestSubstring", "longest-substring-without-repeating-characters", "How long is the longest stretch with no character twice?", "'zxyzxyz'", "3"],
    ["Substring With a Duplicate Budget", "Follow-up", "longestSubstringWithDuplicateBudget", "longest-substring-without-repeating-characters", "Up to k repeats are now allowed.", "'abaccc', 1", "4"],
    ["Kth Largest Element in an Array", "Medium", "findKthLargest", "kth-largest-element-in-an-array", "Return the kth largest value.", "[2, 3, 1, 5, 4], 2", "4"],
    ["Top K Frequent Elements", "Medium", "topKFrequent", "top-k-frequent-elements", "Return the k values that appear most often.", "[1, 2, 2, 3, 3, 3], 2", "[2, 3]"],
    ["Container With Most Water", "Medium", "maxArea", "container-with-most-water", "Which two bars hold the most water between them?", "[1, 7, 2, 5, 4, 7, 3, 6]", "36"],
    ["Products of Array Except Self", "Medium", "productExceptSelf", "products-of-array-except-self", "Each position gets the product of every other value.", "[1, 2, 4, 6]", "[48, 24, 12, 8]"],
    ["Sliding Window Products", "Follow-up", "slidingWindowProducts", "products-of-array-except-self", "Return the product inside every window of k values.", "[2, -1, 3, 4, 2], 3", "[-6, -12, 24]"],
    ["Sliding Window Maximum", "Hard", "maxSlidingWindow", "sliding-window-maximum", "Slide a window of k values along the list. Return the largest at each step.", "[1, 2, 1, 0, 4, 2, 6], 3", "[2, 2, 4, 4, 6]"],
    ["Longest Bounded Window", "Follow-up", "longestBoundedWindow", "sliding-window-maximum", "Find the longest window whose largest and smallest values stay within a limit.", "[10, 1, 2, 4, 7, 2], 5", "4"],
    ["Capped Water Queries", "Follow-up", "trapAtLevels", "trapping-rain-water", "The water can now rise only to a given level.", "[4, 0, 2, 0, 4], [0, 1, 3, 7]", "[0, 2, 7, 10]"],
]
// the problem a follow-up comes after
const PARENT = new Map(PROBLEMS.filter((p) => p[1] !== "Follow-up").map((p) => [p[3], p[0]]))
// A follow-up is a later part of its problem's interview, so its card says which part, and a click
// starts the problem it follows.
const PART = new Map(PROBLEMS.filter((p) => p[1] === "Follow-up").map((p) => [p[0], 2 + PROBLEMS.filter((q) => q[1] === "Follow-up" && q[3] === p[3]).findIndex((q) => q[0] === p[0])]))

// The finale, pinned for a few screens. Cards stand in a ring around the heading. Scrolling
// drops you into the ring: the cards turn to face you and open into a curved wall, then
// the wall gives way to the closing line.
// The LeetCode number of each collected problem, written from memory by the AI, not read from the
// data (the files carry no number). Follow-ups are ours, so they have none.
// Company tags ("asked at ...") are not here: only 19 of the collected problems carry any.
const LC: Record<string, number> = {
    "Two Sum": 1,
    "Merge Intervals": 56,
    "Meeting Rooms II": 253,
    "Trapping Rain Water": 42,
    "Valid Parentheses": 20,
    "Group Anagrams": 49,
    "Find All Anagrams in a String": 438,
    "Max Consecutive Ones": 485,
    "Minimum Window Substring": 76,
    "Longest Substring Without Repeating Characters": 3,
    "Kth Largest Element in an Array": 215,
    "Top K Frequent Elements": 347,
    "Container With Most Water": 11,
    "Products of Array Except Self": 238,
    "Sliding Window Maximum": 239,
}

// PLACEHOLDER, NOT REAL: company names are dealt out to the cards in a fixed shuffle so the
// design can be judged (Saaz, 2026-12-22). Nobody has said which company asked which problem.
// Replace with a real mapping, or take the tags off, before the page goes public.
const ASKED = ["Amazon", "Google", "Meta", "Stripe", "Microsoft", "Apple", "Uber", "Netflix"]

// Try-out: a small drawing of the problem on its card, in place of the sentence and the example, so the
// cards stop being 48 copies of one text layout. Each shows the card's own example.
// Ink is the card's text colour; --ah is the accent and --at the text that sits on it.
const W = 162
const lay = (n: number, max = 26, gap = 3) => {
    const w = Math.min(max, (W - gap * (n - 1)) / n)
    const x0 = (W - n * w - (n - 1) * gap) / 2
    return { w, x: (i: number) => x0 + i * (w + gap), c: (i: number) => x0 + i * (w + gap) + w / 2 }
}
// a row of boxed values; `hot` ones are filled with the accent, `dim` ones are the ones left out
const cells = (vals: (string | number)[], y: number, hot: number[] = [], dim: number[] = [], max = 26) => {
    const L = lay(vals.length, max)
    return vals.map((v, i) => (
        <g key={y + "-" + i} opacity={dim.includes(i) ? 0.3 : 1}>
            <rect x={L.x(i)} y={y} width={L.w} height="26" rx="4" fill={hot.includes(i) ? "var(--ah)" : "none"} stroke="currentColor" strokeOpacity={hot.includes(i) ? 0 : 0.28} />
            <text x={L.c(i)} y={y + 17.5} textAnchor="middle" fontSize={String(v).length > 2 ? 10 : 12} fill={hot.includes(i) ? "var(--at)" : "currentColor"}>
                {v}
            </text>
        </g>
    ))
}
// an outline round boxes a to b of a row of n
const win = (n: number, a: number, b: number, y: number) => {
    const L = lay(n)
    return <rect key={"w" + a} x={L.x(a) - 3} y={y - 4} width={L.x(b) + L.w - L.x(a) + 6} height="34" rx="7" fill="none" stroke="var(--ah)" strokeWidth="2" />
}
// a bracket under boxes a to b, with a number below it
const under = (n: number, a: number, b: number, y: number, label?: string | number) => {
    const L = lay(n)
    const x1 = L.x(a) + 1, x2 = L.x(b) + L.w - 1
    return (
        <g key={"u" + a}>
            <path d={`M${x1} ${y - 4}V${y}H${x2}V${y - 4}`} fill="none" stroke="var(--ah)" strokeWidth="2" />
            {label !== undefined && note((x1 + x2) / 2, y + 16, label)}
        </g>
    )
}
const note = (x: number, y: number, label: string | number, faint = false) => (
    <text key={"n" + x + "-" + y} x={x} y={y} textAnchor="middle" fontSize="12" fill="currentColor" fillOpacity={faint ? 0.5 : 1}>
        {label}
    </text>
)
const arc = (x1: number, x2: number, y: number, h: number) => <path key={"a" + x1 + "-" + x2} d={`M${x1} ${y}C${x1} ${y - h} ${x2} ${y - h} ${x2} ${y}`} fill="none" stroke="var(--ah)" strokeWidth="2" />
const bars = (vals: number[], hot: number[]) => {
    const L = lay(vals.length, 30, 10)
    const u = 70 / Math.max(...vals)
    return vals.map((v, i) => (
        <g key={i}>
            <rect x={L.x(i)} y={96 - v * u} width={L.w} height={v * u} rx="3" fill={hot.includes(i) ? "var(--ah)" : "currentColor"} fillOpacity={hot.includes(i) ? 1 : 0.22} />
            <text x={L.c(i)} y={90 - v * u} textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity={hot.includes(i) ? 1 : 0.6}>
                {v}
            </text>
        </g>
    ))
}
const pill = (x: number, y: number, word: string, look: 0 | 1 | 2) => (
    <g key={word}>
        <rect x={x} y={y} width={word.length * 7 + 12} height="22" rx="6" fill={look === 0 ? "var(--ah)" : "none"} stroke="currentColor" strokeOpacity={look === 0 ? 0 : look === 1 ? 0.6 : 0.28} />
        <text x={x + (word.length * 7 + 12) / 2} y={y + 15} textAnchor="middle" fontSize="11" fill={look === 0 ? "var(--at)" : "currentColor"}>
            {word}
        </text>
    </g>
)
const svg = (kids: ReactNode) => (
    <svg viewBox="0 0 162 100" aria-hidden="true">
        {kids}
    </svg>
)
const L4 = lay(4), L5 = lay(5)
const L6 = lay(6), L7 = lay(7)
// thin bars under a row of four boxes, one for each stretch a to b
const spans = (list: [number, number][], y: number, step: number) =>
    list.map(([a, b], i) => <rect key={"s" + i} x={L4.x(a)} y={y + i * step} width={L4.x(b) + L4.w - L4.x(a)} height="5" rx="2.5" fill="var(--ah)" />)
// Home's suggestion cards use these too (`components/ProblemArt.tsx`).
// eslint-disable-next-line react-refresh/only-export-components
export const ART: Record<string, ReactNode> = {
    // twoSum([3, 4, 5, 6], 7): 3 and 4
    "Two Sum": svg(
        <>
            {cells([3, 4, 5, 6], 50, [0, 1])}
            {arc(L4.c(0), L4.c(1), 46, 26)}
            {note((L4.c(0) + L4.c(1)) / 2, 18, 7)}
        </>,
    ),
    // countPairSums([1, 1, 2, 3], 3, 4) is 4: either 1 with the 2, either 1 with the 3
    "Count Pair Sums": svg(
        <>
            {cells([1, 1, 2, 3], 66)}
            {arc(L4.c(0) - 4, L4.c(2) - 4, 62, 40)}
            {arc(L4.c(1) - 4, L4.c(2) + 4, 62, 18)}
            {arc(L4.c(0) + 4, L4.c(3) + 4, 62, 76)}
            {arc(L4.c(1) + 4, L4.c(3) - 4, 62, 44)}
        </>,
    ),
    // merge([[1, 3], [1, 5], [6, 7]]) is [[1, 5], [6, 7]]
    "Merge Intervals": svg(
        <>
            <g fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.2">
                <rect x="20" y="8" width="40" height="12" rx="4" />
                <rect x="20" y="26" width="80" height="12" rx="4" />
                <rect x="120" y="44" width="20" height="12" rx="4" />
            </g>
            <path d="M6 68H156" stroke="currentColor" strokeOpacity=".25" strokeDasharray="2 4" />
            <rect x="20" y="80" width="80" height="14" rx="4" fill="var(--ah)" />
            <rect x="120" y="80" width="20" height="14" rx="4" fill="var(--ah)" />
        </>,
    ),
    // minMeetingRooms([(0, 40), (5, 10), (15, 20)]) is 2: two rows, one per room
    "Meeting Rooms II": svg(
        <>
            <path d="M6 36H156M6 74H156" stroke="currentColor" strokeOpacity=".25" strokeDasharray="2 4" />
            <rect x="7" y="28" width="148" height="16" rx="4" fill="var(--ah)" />
            <rect x="25.5" y="66" width="18.5" height="16" rx="4" fill="var(--ah)" />
            <rect x="62.5" y="66" width="18.5" height="16" rx="4" fill="var(--ah)" />
        </>,
    ),
    // trap([0, 2, 0, 3, 1, 0, 1, 3, 2, 1]) is 9: 2 in the first dip, 7 between the two tall bars
    "Trapping Rain Water": svg(
        <>
            <rect x="32" y="52" width="18" height="44" fill="var(--ah)" />
            <rect x="64" y="30" width="50" height="66" fill="var(--ah)" />
            <g fill="currentColor" fillOpacity=".3">
                {[0, 2, 0, 3, 1, 0, 1, 3, 2, 1].map((h, i) => h > 0 && <rect key={i} x={2 + i * 16} y={96 - h * 22} width="14" height={h * 22} rx="2" />)}
            </g>
            <path d="M0 96.5H162" stroke="currentColor" strokeOpacity=".4" />
        </>,
    ),
    // trapAtLevels([4, 0, 2, 0, 4], [0, 1, 3, 7]) is [0, 2, 7, 10]: capped at level 3 the water holds 7
    "Capped Water Queries": svg(
        <>
            <rect x="30" y="36" width="102" height="60" fill="var(--ah)" />
            <g fill="currentColor" fillOpacity=".3">
                <rect x="4" y="16" width="26" height="80" rx="2" />
                <rect x="68" y="56" width="26" height="40" rx="2" />
                <rect x="132" y="16" width="26" height="80" rx="2" />
            </g>
            <path d="M0 35.5H162" stroke="currentColor" strokeOpacity=".7" strokeDasharray="3 4" />
            <path d="M0 96.5H162" stroke="currentColor" strokeOpacity=".4" />
        </>,
    ),
    // maxArea([1, 7, 2, 5, 4, 7, 3, 6]) is 36: the first 7 and the 6, six apart, filled to 6
    "Container With Most Water": svg(
        <>
            <rect x="33" y="24" width="112" height="72" fill="var(--ah)" />
            <g fill="currentColor">
                {[1, 7, 2, 5, 4, 7, 3, 6].map((h, i) => (
                    <rect key={i} x={5 + i * 20} y={96 - h * 12} width="8" height={h * 12} rx="2" fillOpacity={i === 1 || i === 7 ? 0.75 : 0.3} />
                ))}
            </g>
            <path d="M0 96.5H162" stroke="currentColor" strokeOpacity=".4" />
        </>,
    ),
    // isValid('([{}])') is True: every bracket is joined to the one that closes it
    "Valid Parentheses": svg(
        <>
            <g fill="none">
                <path d="M21 52V34a16 16 0 0 1 16-16h88a16 16 0 0 1 16 16v18" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.6" />
                <path d="M45 52V42a12 12 0 0 1 12-12h48a12 12 0 0 1 12 12v10" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.6" />
                <path d="M69 52v-4a8 8 0 0 1 8-8h8a8 8 0 0 1 8 8v4" stroke="var(--ah)" strokeWidth="2" />
            </g>
            <g fontSize="26" textAnchor="middle" fill="currentColor">
                {"([{}])".split("").map((ch, i) => (
                    <text key={i} x={21 + i * 24} y="84">
                        {ch}
                    </text>
                ))}
            </g>
        </>,
    ),
    // longestValidBrackets('([{}]') is 4: [{}]
    "Longest Valid Bracket Substring": svg(
        <>
            {cells("([{}]".split(""), 30)}
            {win(5, 1, 4, 30)}
            {note((L5.c(1) + L5.c(4)) / 2, 84, 4)}
        </>,
    ),
    // groupAnagrams(['act', 'pots', 'tops', 'cat', 'stop', 'hat'])
    "Group Anagrams": svg(
        <>
            {pill(4, 6, "pots", 0)}
            {pill(48, 6, "tops", 0)}
            {pill(92, 6, "stop", 0)}
            {pill(4, 39, "act", 1)}
            {pill(41, 39, "cat", 1)}
            {pill(4, 72, "hat", 2)}
        </>,
    ),
    // findAnagrams('baca', 'ac') is [1, 2]: "ac" starts at 1, "ca" at 2
    "Find All Anagrams in a String": svg(
        <>
            {cells("baca".split(""), 12)}
            {spans([[1, 2], [2, 3]], 58, 18)}
            {note(L4.x(1) - 10, 64, 1)}
            {note(L4.x(2) - 10, 82, 2)}
        </>,
    ),
    // countAnagramCovers('baca', 'ac') is 5: ac, ca, bac, aca, baca
    "Count Anagram Covers": svg(
        <>
            {cells("baca".split(""), 8)}
            {spans([[1, 2], [2, 3], [0, 2], [1, 3], [0, 3]], 46, 11)}
        </>,
    ),
    // findMaxConsecutiveOnes([1, 1, 0, 1, 1, 1]) is 3
    "Max Consecutive Ones": svg(
        <>
            {cells([1, 1, 0, 1, 1, 1], 28, [3, 4, 5])}
            {under(6, 3, 5, 66, 3)}
        </>,
    ),
    // findMaxConsecutiveOnesWithFlips([1, 1, 0, 1, 0, 1, 1], 1) is 4: flip the first zero
    "Longest Run After Flips": svg(
        <>
            {cells([1, 1, 0, 1, 0, 1, 1], 30, [2])}
            {win(7, 0, 3, 30)}
            {note((L7.c(0) + L7.c(3)) / 2, 84, 4)}
        </>,
    ),
    // minWindow('OUZODYXAZV', 'XYZ') is 'YXAZ'
    "Minimum Window Substring": svg(
        <>
            {cells("OUZODYXAZV".split(""), 36, [5, 6, 8])}
            {win(10, 5, 8, 36)}
        </>,
    ),
    // lengthOfLongestSubstring('zxyzxyz') is 3: zxy
    "Longest Substring Without Repeating Characters": svg(
        <>
            {cells("zxyzxyz".split(""), 30)}
            {win(7, 0, 2, 30)}
            {note(L7.c(1), 84, 3)}
        </>,
    ),
    // longestSubstringWithDuplicateBudget('abaccc', 1) is 4: abac repeats one character once
    "Substring With a Duplicate Budget": svg(
        <>
            {cells("abaccc".split(""), 30)}
            {win(6, 0, 3, 30)}
            {note((L6.c(0) + L6.c(3)) / 2, 84, 4)}
        </>,
    ),
    // findKthLargest([2, 3, 1, 5, 4], 2) is 4
    "Kth Largest Element in an Array": svg(bars([2, 3, 1, 5, 4], [4])),
    // topKFrequent([1, 2, 2, 3, 3, 3], 2) is [2, 3]
    "Top K Frequent Elements": svg(
        <>
            {cells([1, 2, 2, 3, 3, 3], 28, [1, 2, 3, 4, 5])}
            {under(6, 1, 2, 66, "×2")}
            {under(6, 3, 5, 66, "×3")}
        </>,
    ),
    // productExceptSelf([1, 2, 4, 6]) is [48, 24, 12, 8]: the second answer is 1 times 4 times 6
    "Products of Array Except Self": svg(
        <>
            {cells([1, 2, 4, 6], 6, [], [1])}
            <path d={`M${L4.c(0)} 34L${L4.c(1) - 5} 64M${L4.c(2)} 34L${L4.c(1) + 2} 64M${L4.c(3)} 34L${L4.c(1) + 8} 64`} stroke="var(--ah)" strokeWidth="2" />
            {cells([48, 24, 12, 8], 66, [1])}
        </>,
    ),
    // slidingWindowProducts([2, -1, 3, 4, 2], 3) is [-6, -12, 24]: the first window gives -6
    "Sliding Window Products": svg(
        <>
            {cells([2, -1, 3, 4, 2], 30)}
            {win(5, 0, 2, 30)}
            {note(L5.c(1), 84, "2 × −1 × 3")}
        </>,
    ),
    // maxSlidingWindow([1, 2, 1, 0, 4, 2, 6], 3): the window over 1, 0, 4 gives 4
    "Sliding Window Maximum": svg(
        <>
            {cells([1, 2, 1, 0, 4, 2, 6], 30, [4])}
            {win(7, 2, 4, 30)}
            {note(L7.c(3), 84, 4)}
        </>,
    ),
    // longestBoundedWindow([10, 1, 2, 4, 7, 2], 5) is 4: 2, 4, 7, 2 spans 7 minus 2
    "Longest Bounded Window": svg(
        <>
            {cells([10, 1, 2, 4, 7, 2], 30, [4])}
            {win(6, 2, 5, 30)}
            {note((L6.c(2) + L6.c(5)) / 2, 84, "7 − 2")}
        </>,
    ),
}

// a fixed "random" number from 0 to 1 for card i, so every visit scatters the cards the same way
const rnd = (i: number, salt: number) => {
    const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
    return x - Math.floor(x)
}
const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
}

// Where card i stands when it is mi of the way from the ring (0) to the wall (1). In the ring the
// three rows are three tiers, each a step lower and further out; in the wall they are three full
// rows. Half way through its turn a card is thrown furthest off its place.
const place = (i: number, mi: number) => {
    const row = (i % 3) - 1, k = 4 * mi * (1 - mi)
    const jx = rnd(i, 2) - 0.3, jy = rnd(i, 3) * 2 - 1, jr = rnd(i, 4) * 2 - 1, jz = rnd(i, 5) * 2 - 1
    return `translateX(${(430 + mi * 113 + (1 - mi) * row * 34 + k * jx * 150).toFixed(2)}px) translateY(${(row * (40 + mi * 250) + k * jy * 90).toFixed(2)}px) rotateY(${(mi * -90 + k * jr * 34).toFixed(2)}deg) rotateZ(${(k * jz * 14).toFixed(2)}deg)`
}

function Finale({ start }: { start: Start }) {
    const wrap = useRef<HTMLElement>(null)
    const drag = useRef<{ last: number; dir: number } | null>(null)
    // how far round the ring has turned, in degrees, for working out which side a grabbed card is on
    const turned = useRef(0)
    // how far the pointer has dragged the ring since the last frame, in degrees
    const pull = useRef(0)
    const morph = useRef(0)
    // where the pointer is over the scene, -1 to 1 each way: the view leans a little towards it
    const look = useRef({ x: 0, y: 0 })
    useEffect(() => {
        const el = wrap.current!
        let raf = 0, on = false, angle = 0, t0 = 0, y0 = window.scrollY
        const still = reduced()
        const cardEls = Array.from(el.querySelectorAll<HTMLElement>(".r-card"))
        const faceEls = cardEls.map((c) => Array.from(c.querySelectorAll<HTMLElement>(".r-face")))
        const n = cardEls.length
        const fades: number[] = []
        const turns: number[] = []
        const looks: string[] = []
        let lx = 0, ly = 0
        // how fast the ring is turning by itself, in degrees a millisecond: scrolling and letting go of a drag throw it
        let vel = 0
        // the slow idle turn stops while the ring is held and eases back afterwards
        let idle = 1
        const tilt = el.querySelector<HTMLElement>(".r-tilt")!
        const ring = el.querySelector<HTMLElement>(".r-ring")!
        const pin = el.querySelector<HTMLElement>(".r-pin")!
        const mid = el.querySelector<HTMLElement>(".r-mid")!
        const hint = el.querySelector<HTMLElement>(".r-hint")!
        // Everything below is written straight onto the element it moves, and only when it changed.
        // A variable set on the section would make the browser restyle all 48 cards on every frame.
        const sent: Record<string, string> = {}
        const put = (node: HTMLElement, name: string, v: string) => {
            if (sent[name] === v) return
            sent[name] = v
            node.style.setProperty(name, v)
        }
        let rs = 1
        const size = () => (rs = parseFloat(getComputedStyle(tilt).getPropertyValue("--rs")) || 1)
        size()
        window.addEventListener("resize", size)
        const tick = (t: number) => {
            const dt = Math.min(64, t - (t0 || t))
            t0 = t
            const y = window.scrollY
            vel += (y - y0) * 0.000625
            y0 = y
            const b = el.getBoundingClientRect()
            const p = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - window.innerHeight)))
            const m = sstep(0.08, 0.46, p)
            morph.current = m
            // the view eases after the pointer
            const k = Math.min(1, dt * 0.005)
            lx += (look.current.x - lx) * k
            ly += (look.current.y - ly) * k
            const held = !!drag.current
            if (held) {
                // held, the ring goes exactly as far as the pointer went, however many times the mouse
                // reported in this frame, and remembers its speed for when it is let go
                const d = pull.current
                pull.current = 0
                angle += d
                if (dt > 0) vel += (d / dt - vel) * Math.min(1, dt / 50)
            } else {
                angle += vel * dt
                vel *= Math.pow(0.92, dt / 16)
            }
            idle += ((held ? 0 : 1) - idle) * Math.min(1, dt * 0.004)
            if (!still) angle += dt * 0.004 * (1 - m * 0.6) * idle
            turned.current = angle
            ring.style.transform = `rotateY(${angle.toFixed(2)}deg)`
            tilt.style.transform = `scale(var(--rs,1)) rotateY(${(lx * (2 + m * 4)).toFixed(3)}deg) rotateX(${(ly * (-1.5 - m * 2.5)).toFixed(3)}deg) translateZ(${(m * 680).toFixed(1)}px) rotateX(${((1 - m) * -50).toFixed(2)}deg)`
            put(mid, "--txt", (1 - sstep(0.05, 0.18, p)).toFixed(3))
            // the edges of the wall go soft first, then the whole of it
            const bl = sstep(0.56, 0.84, p), out = sstep(0.76, 1, p)
            put(pin, "--out", out.toFixed(3))
            put(hint, "--hint", (sstep(0.44, 0.5, p) * (1 - sstep(0.62, 0.7, p))).toFixed(3))
            // each card blurs by how far round the wall it is from the middle of the view. Once you are
            // inside the ring the sides are always a little out of focus, like a lens, and more so
            // while the ring is moving fast
            const lens = m * (0.26 + 0.5 * Math.min(1, Math.abs(vel) * 4)) + bl
            const lean = Math.cos(((1 - m) * 50 * Math.PI) / 180)
            for (let i = 0; i < n; i++) {
                const card = cardEls[i]!, faces = faceEls[i]!
                // each card turns to face you at its own moment, and is thrown a little off its
                // place while it turns, so the ring breaks up on the way in instead of folding as one
                const late = rnd(i, 1) * 0.16
                const mi = Math.round(sstep(0.08 + late, 0.3 + late, p) * 1000) / 1000
                if (turns[i] !== mi) {
                    turns[i] = mi
                    card.style.transform = place(i, mi)
                }
                let d = Math.abs((((i * 360) / n + angle - 90) % 360 + 540) % 360 - 180)
                d = Math.max(0, d - 16 * (1 - out))
                const px = lens <= 0 || d > 75 ? 0 : Math.min(16, Math.round(lens * d * 0.5) / 2)
                // Moving inside the ring would fly the view straight through the cards on the near side.
                // Fade each one out before it gets close, so the way in is always clear. Depth is worked
                // out the way the card is placed: 1000 is where the viewer stands.
                const th = (((i * 360) / n + angle) * Math.PI) / 180
                const z = m * 680 - (430 + mi * 113) * Math.sin(th) * lean
                const o = m < 0.02 ? 1 : Math.round((1 - sstep(380, 640, rs * z)) * 50) / 50
                if (fades[i] !== o) {
                    fades[i] = o
                    for (const f of faces) f.style.opacity = String(o)
                    card.style.visibility = o === 0 ? "hidden" : "visible"
                }
                // cards further from you are darker, so the ring has a near side and a far side
                const l = Math.round((0.58 + 0.42 * sstep(-330, 110, z)) * 50) / 50
                const lookNow = px ? `blur(${px}px) brightness(${l})` : `brightness(${l})`
                if (looks[i] !== lookNow) {
                    looks[i] = lookNow
                    for (const f of faces) f.style.filter = lookNow
                }
            }
            if (on) raf = requestAnimationFrame(tick)
        }
        const io = new IntersectionObserver(([e]) => {
            const now = !!e?.isIntersecting
            if (now && !on) {
                t0 = 0
                y0 = window.scrollY
                raf = requestAnimationFrame(tick)
            }
            on = now
        })
        io.observe(el)
        return () => {
            on = false
            cancelAnimationFrame(raf)
            io.disconnect()
            window.removeEventListener("resize", size)
        }
    }, [])
    const down = (e: ReactPointerEvent) => {
        if (e.pointerType !== "mouse") return
        pull.current = 0
        // The card you grab goes with the pointer: one on the near side of the ring turns it one way,
        // one on the far side (all you see once inside the wall) turns it the other. The side is
        // fixed for the whole drag, so there is no point in the scroll where dragging does nothing.
        const spoke = (e.target as HTMLElement).closest<HTMLElement>(".r-spoke")
        let dir = morph.current < 0.5 ? 1 : -1
        if (spoke?.parentElement) {
            const all = spoke.parentElement.children
            const th = ((Array.prototype.indexOf.call(all, spoke) * 360) / all.length + turned.current) * (Math.PI / 180)
            dir = Math.sin(th) < 0 ? 1 : -1
        }
        drag.current = { last: e.clientX, dir }
        e.currentTarget.setPointerCapture(e.pointerId)
    }
    // a click that wasn't a drag starts the card under it (the drag holds the pointer, so look it up by position)
    const from = useRef({ x: 0, y: 0 })
    const pick = (e: ReactMouseEvent) => {
        if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 6 || start.starting) return
        const id = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-pid]")?.dataset.pid
        if (id) start.start(id)
    }
    const move = (e: ReactPointerEvent) => {
        if (e.pointerType === "mouse" && !reduced()) {
            const b = e.currentTarget.getBoundingClientRect()
            look.current = { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: ((e.clientY - b.top) / b.height) * 2 - 1 }
        }
        const d = drag.current
        if (!d) return
        pull.current += (e.clientX - d.last) * 0.1 * d.dir
        d.last = e.clientX
    }
    const up = () => (drag.current = null)
    const leave = () => (look.current = { x: 0, y: 0 })
    // 48 cards: every problem twice and two a third time, to pack the ring and fill three rows of the wall
    const cards = [...PROBLEMS, ...PROBLEMS, ...PROBLEMS.slice(0, 2)]
    const N = cards.length
    const face = (c: (typeof PROBLEMS)[number], i: number, back = false) => (
        <div className={"r-face" + (back ? " back" : "") + (ART[c[0]] ? " art" : "")} data-pid={c[3]} title={PART.has(c[0]) ? "Start " + PARENT.get(c[3]) + ". " + c[0] + " is part " + PART.get(c[0]) + "." : "Start " + c[0]}>
            <span className="r-head">
                <span className="r-asked">{ASKED[((i % PROBLEMS.length) * 5 + 2) % ASKED.length]}</span>
                <span className="r-level">{PART.has(c[0]) ? "Part " + PART.get(c[0]) : c[1]}</span>
            </span>
            {ART[c[0]] && <span className="r-art">{ART[c[0]]}</span>}
            <span className="r-title">{c[0]}</span>
            {(LC[c[0]] || c[1] === "Follow-up") && <span className="r-lc">{PART.has(c[0]) ? "After " + PARENT.get(c[3]) + (LC[c[0]] ? " · LeetCode " + LC[c[0]] : "") : "LeetCode " + LC[c[0]]}</span>}
            {!ART[c[0]] && <span className="r-say">{c[4]}</span>}
            <span className="r-ex" hidden={!!ART[c[0]]}>
                <span>
                    <i>&gt;&gt;&gt;</i> {c[2]}({c[5]})
                </span>
                <span className="r-out">{c[6]}</span>
            </span>
        </div>
    )
    return (
        <section className="s-finale" id="problems" ref={wrap}>
            <div className="r-pin" onPointerDownCapture={(e) => (from.current = { x: e.clientX, y: e.clientY })} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={leave} onClick={pick}>
                <div className="r-stage">
                    <div className="r-tilt">
                        <div className="r-ring">
                            {cards.map((c, i) => (
                                <div className="r-spoke" key={i} style={{ transform: `rotateY(${(i * 360) / N}deg)` }}>
                                    <div className="r-card" style={{ transform: place(i, 0) }} aria-hidden={i >= PROBLEMS.length}>
                                        {face(c, i)}
                                        {face(c, i, true)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <span className="r-hint">
                    <i>Drag to look around · click</i><u>Tap</u> a problem to start
                </span>
                <div className="r-mid">
                    <span className="r-count">{start.starting ? "Starting…" : "Thousands of problems · click one to start"}</span>
                    {/* "Thousands of problems" above is a plan, not a count: 1,033 are collected, plus our own 11. */}
                    {/* The problems shown are collected NeetCode and LeetCode ones. NOT TRUE YET: nothing says which
                        company asked which, and the live site's database holds none of them, so a card
                        there answers "That problem doesn't exist." until they are loaded. */}
                    <h2>
                        Straight from past interviews <span className="dim">at companies and LeetCode.</span>
                    </h2>
                </div>
            </div>
        </section>
    )
}

/* ------------------------------------------------------------------ */
/* Words that darken one by one as the text scrolls up the screen      */
/* ------------------------------------------------------------------ */

function Scrub({ text }: { text: string }) {
    const ref = useRef<HTMLSpanElement>(null)
    useEffect(() => {
        if (reduced()) return
        const el = ref.current!
        const words = Array.from(el.children) as HTMLElement[]
        const shown: string[] = []
        const on = () => {
            const b = el.getBoundingClientRect()
            const vh = window.innerHeight
            const p = (vh * 0.95 - b.top) / (vh * 0.3 + b.height)
            words.forEach((w, i) => {
                const x = Math.min(1, Math.max(0, p * (words.length + 1) - i))
                const o = (0.16 + 0.84 * x).toFixed(3)
                if (shown[i] === o) return
                shown[i] = o
                w.style.opacity = o
            })
        }
        window.addEventListener("scroll", on, { passive: true })
        window.addEventListener("resize", on)
        on()
        return () => {
            window.removeEventListener("scroll", on)
            window.removeEventListener("resize", on)
        }
    }, [])
    return (
        <span ref={ref} className="s-scrub">
            {text.split(" ").map((w, i) => (
                <span key={i}>{w} </span>
            ))}
        </span>
    )
}

/* ------------------------------------------------------------------ */
/* Hero: pinned for a screen. Scrolling lifts the demo into the middle  */
/* and lets the fog rise over the headline.                             */
/* ------------------------------------------------------------------ */

// The logo still loads from the old Framer site. Put the file in apps/web/public and point this at it.
/* ------------------------------------------------------------------ */
/* Feedback: pick the thing you struggle with, see how it's handled    */
/* ------------------------------------------------------------------ */

// Illustrative report excerpts, and how each one comes back in later interviews.
const SPOTS = [
    {
        pick: "I go quiet while I code.",
        area: "Communication",
        kind: "sound",
        mark: "14:20 · two minutes of silence",
        quote: "Oh, I'm merging into the last one I kept.",
        explanation: "You explained the merge after you wrote it.",
        example: "I’ll compare each booking with the last one I kept. If they overlap, I’ll extend that booking.",
    },
    {
        pick: "I keep missing edge cases.",
        area: "Testing",
        kind: "tests",
        mark: "18:40 · called it done",
        quote: "I think that covers it.",
        explanation: "The given examples passed, so you stopped. Neither was an empty list.",
        example: "Run an empty list before you call it done. Line 3 reads the first booking, so it crashes.",
        act: true,
    },
    {
        pick: "I struggle with time complexity.",
        area: "Complexity",
        kind: "cost",
        mark: "21:05 · asked about runtime",
        quote: "It’s n log n… because of the loop?",
        explanation: "You got the runtime right. The loop is linear, though. Sorting is the expensive step.",
        example: "Sorting takes O(n log n). I scan the list once after that, so the total is still O(n log n).",
    },
] as const
// where the quiet stretch sits on the sound strip (0 to 1)
const QUIET: [number, number] = [0.3, 0.44]
const STRIP = 72
// a fixed, uneven sound strip: the same every visit, with no library
const stripBar = (k: number) => 0.22 + 0.78 * Math.abs(Math.sin(k * 12.9898) * Math.cos(k * 4.1414 + 1))

function Feedback() {
    const [i, setI] = useState(0)
    const s = SPOTS[i]!
    return (
        <>
        <section className="s-try" id="feedback">
            <div className="f-sky">
                <Shader mode={3} />
            </div>
            <div className="s-wrap">
                <div className="f-grid rv">
                    <div className="f-side">
                        <h2 className="f-h1">
                            <Scrub text="Where do you struggle?" />
                        </h2>
                        <div className="f-picks" role="group" aria-label="What goes wrong for you">
                            {SPOTS.map((x, k) => (
                                <button key={x.pick} type="button" className={"f-pick" + (k === i ? " on" : "")} aria-pressed={k === i} onClick={() => setI(k)}>
                                    <span className="f-no" />
                                    {x.pick}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="f-step" aria-live="polite">
                        <div className="f-sheet">
                        <div className="f-top">
                            <span className="f-area">{s.area}</span>
                            <span className="f-eg">Example report</span>
                        </div>
                        <div className="f-proof" key={"p" + i} aria-hidden>
                            <span className="f-mark">{s.mark}</span>
                            {s.kind === "sound" && (
                                <div className="f-strip">
                                    {Array.from({ length: STRIP }, (_, k) => {
                                        const inside = k / STRIP >= QUIET[0] && k / STRIP < QUIET[1]
                                        return <i key={k} className={inside ? "in" : ""} style={{ height: (inside ? 5 : Math.round(stripBar(k) * 100)) + "%" }} />
                                    })}
                                </div>
                            )}
                            {s.kind === "tests" && (
                                <div className="f-rows">
                                    <div><i className="ok" />overlap<b>given example · passed</b></div>
                                    <div><i className="ok" />sorted<b>given example · passed</b></div>
                                    <div className="in"><i />empty list<b>hidden test · failed</b></div>
                                </div>
                            )}
                            {s.kind === "cost" && (
                                <div className="f-rows f-code">
                                    <div className="in">intervals.sort()<b>n log n</b></div>
                                    <div>for start, end in intervals[1:]:<b>n</b></div>
                                    <div>{"    "}merged.append([start, end])<b>1</b></div>
                                </div>
                            )}
                        </div>
                        <div className="f-coach" key={s.kind}>
                            <p className="f-quote">You said “{s.quote}”</p>
                            <p className="f-explanation">{s.explanation}</p>
                            <p className="f-next"><span>{"act" in s ? "Next time" : "Try saying"}</span>{"act" in s ? s.example : "“" + s.example + "”"}</p>
                        </div>
                        <ReportNote index={i}/>
                    </div>
                    </div>
                </div>
                <MemoryPreview index={i}/>
            </div>
        </section>
        {import.meta.env.DEV && ["calendar", "trail", "timeline"].includes(new URLSearchParams(location.search).get("roadmap") ?? "") && <Roadmap />}
        </>
    )
}

// The mountains again, pinned while you scroll. The interview room does three things
// in turn, then becomes the launch video. Two layouts to compare, picked with the "Scene" switch.
const RoomView = lazy(() => import("./AnimaticThree").then((m) => ({ default: m.RoomView })))
const TELL = ["It reads your code.", "It asks, out loud.", "It writes on the board."]
const ease = (t: number) => t * t * (3 - 2 * t)
const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)))
// the screen grows with the scroll until it fills the window, then it is the video
// then it settles back into a card, so the next section slides in over the mountains
const tellScreen = (p: number, narrow: boolean) => {
    const full = ease(span(p, 0, 0.72)) - ease(span(p, 0.86, 1)) * 0.45
    // with reduced motion the screen keeps one size; only the captions and what is lit change
    const grow = reduced() ? (narrow ? 0.94 : 0.82) : narrow ? 0.88 + 0.12 * full : 0.58 + 0.42 * full
    return {
        transform: `translate(-50%,-50%) translateY(${((1 - ease(span(p, 0, 0.72))) * 3 - ease(span(p, 0.86, 1)) * 5 - (narrow ? 5 : 0)).toFixed(2)}vh) scale(${grow.toFixed(4)})`,
        // a phone keeps one radius: changing it on every frame of scrolling makes the phone redraw the whole clipped screen
        borderRadius: narrow ? "18px" : `${((20 * (1 - span(full, 0.8, 1))) / grow).toFixed(1)}px`,
    }
}
function Tell({ playButton }: { playButton: MutableRefObject<HTMLButtonElement | null> }) {
    const wrap = useRef<HTMLElement | null>(null)
    const screen = useRef<HTMLDivElement | null>(null)
    const prog = useRef(0)
    // Only what changes in steps is kept in React. The scroll position itself moves the screen
    // directly, so the room is not drawn again on every frame of scrolling.
    const [at, setAt] = useState({ step: 0, read: false, ask: false, board: 0 })
    const video = useRef<HTMLVideoElement | null>(null)
    // a phone is too narrow for the whole screen to be readable, so it gets a taller frame that shows one part of the room per step
    const [narrow, setNarrow] = useState(() => window.matchMedia("(max-width:700px)").matches)
    useEffect(() => {
        let open = ""
        const on = () => {
            const el = wrap.current
            if (!el) return
            const b = el.getBoundingClientRect()
            const x = Math.min(1, Math.max(0, -b.top / (b.height - window.innerHeight)))
            const e = Math.min(1, Math.max(0, 1 - b.top / window.innerHeight)).toFixed(3)
            if (e !== open) {
                open = e
                el.querySelector<HTMLElement>(".s-dusk")!.style.setProperty("--e", e)
            }
            if (x !== prog.current || !screen.current?.style.transform) {
                prog.current = x
                if (screen.current) Object.assign(screen.current.style, tellScreen(x, narrow))
                const step = x < 0.28 ? 0 : x < 0.5 ? 1 : x < 0.72 ? 2 : 3
                // on a phone the camera moves between steps, so the question leaves before the camera does
                const read = x > 0.08 && x < 0.5, ask = x > 0.3 && x < (narrow ? 0.46 : 0.5), board = Math.round(span(x, 0.53, 0.63) * 200) / 200
                setAt((o) => (o.step === step && o.read === read && o.ask === ask && o.board === board ? o : { step, read, ask, board }))
            }
            // stop the sound once the scene is mostly off the screen
            if (b.bottom < window.innerHeight * 0.5) video.current?.pause()
        }
        if (screen.current) screen.current.style.transform = ""
        on()
        window.addEventListener("scroll", on, { passive: true })
        window.addEventListener("resize", on)
        return () => (window.removeEventListener("scroll", on), window.removeEventListener("resize", on))
    }, [narrow])
    // the video only takes the screen over once it has been started; until then the room stays as it is
    // It is the exported file (public/video/launch-video.mp4, a smaller copy of exports/launch-video.mp4), so it is the same picture everywhere
    const [started, setStarted] = useState(false)
    useEffect(() => {
        const m = window.matchMedia("(max-width:700px)")
        const on = () => setNarrow(m.matches)
        m.addEventListener("change", on)
        return () => m.removeEventListener("change", on)
    }, [])
    // A phone's frame is upright and the video is wide, so on a phone the video opens full screen instead:
    // an iPhone does that by itself when the video is not marked inline, other phones are asked to and turned sideways.
    const play = () => {
        const v = video.current
        setStarted(true)
        if (narrow && v?.requestFullscreen) {
            const o = window.screen.orientation as unknown as { lock?: (o: string) => Promise<void> } | undefined
            v.requestFullscreen().then(() => o?.lock?.("landscape")).catch(() => {})
        }
        void v?.play()
    }
    // leaving full screen on a phone puts the play button back, not the video squeezed into the upright frame
    useEffect(() => {
        const v = video.current
        if (!narrow || !v) return
        const left = () => {
            if (document.fullscreenElement) return
            v.pause()
            setStarted(false)
        }
        v.addEventListener("webkitendfullscreen", left)
        document.addEventListener("fullscreenchange", left)
        return () => (v.removeEventListener("webkitendfullscreen", left), document.removeEventListener("fullscreenchange", left))
    }, [narrow])
    const { step } = at
    const view = !narrow ? undefined : step === 0 ? { x: 690, y: 170, w: 460 } : step === 1 ? { x: 835, y: 330, w: 640 } : { x: 235, y: 500, w: 450 }
    const watch = () => {
        const el = wrap.current
        if (!el) return
        jumpTo(el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * 0.79)
        if (video.current?.paused) play()
    }
    const away = step !== 3
    useEffect(() => {
        if (away) video.current?.pause()
    }, [away])
    // the nav bar would sit over the top of the full-size video, so it steps aside while the video has the screen
    useEffect(() => {
        document.documentElement.classList.toggle("s-watching", started && !away)
        return () => document.documentElement.classList.remove("s-watching")
    }, [started, away])
    return (
        <section className="s-tell" id="how" ref={wrap}>
            <div className="s-pin">
                <div className="s-dusk">
                    <Shader mode={1} scroll={prog} />
                    <div className="s-tellscreen" ref={screen}>
                        <Suspense fallback={<div className="s-videobox" />}>
                            <RoomView read={at.read} ask={at.ask} board={at.board} view={view} ratio="4 / 5" />
                            <div className={"s-tellvideo" + (started && step === 3 ? " on" : "")}>
                                <video ref={video} src="/video/launch-video.mp4" preload="none" playsInline={!narrow} controls={started} tabIndex={started ? 0 : -1} onEnded={() => setStarted(false)} />
                            </div>
                            <button ref={playButton} type="button" className={"s-tellplay" + (step === 3 && !started ? " on" : "")} tabIndex={step === 3 && !started ? 0 : -1} onClick={play}>
                                <i aria-hidden="true" />
                                Watch it happen · 23 seconds<span> · sound on</span>
                            </button>
                        </Suspense>
                    </div>
                    <div className={"s-tellsay" + (step === 3 ? " off" : "")}>
                        <h2 key={step}>{TELL[Math.min(step, 2)]}</h2>
                        <div className="s-tellfoot">
                            <span className="s-tellticks" aria-hidden="true">
                                {TELL.map((t, i) => (
                                    <i key={t} className={i === step ? "on" : ""} />
                                ))}
                            </span>
                            <button type="button" onClick={watch}>
                                Skip to the 23-second video
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}

const LOGO = "/logo.png"
// name, file in /landing/logos, and the height that makes it look the same size as the others
// (the files have different amounts of built-in space). Official files from each company's own site.
const OFFERS: [string, string, number, number][] = [
    ["Stripe", "stripe", 23, 0],
    ["Amazon", "amazon", 23, 4],
    ["Microsoft", "microsoft", 18, 0],
]

function StartButton({ start, light = false }: { start: Start; light?: boolean }) {
    return (
        <button type="button" className={"s-pill" + (light ? " light" : "")} onClick={() => start.start()} disabled={start.starting}>
            {start.starting ? (
                "Starting…"
            ) : (
                <>
                    Start<span className="more">&nbsp;an interview</span>
                </>
            )}
        </button>
    )
}

function Hero({ start, hear }: { start: Start; hear: () => void }) {
    const ref = useRef<HTMLElement>(null)
    const [progress, setProgress] = useState(0)
    useEffect(() => {
        const copy = ref.current!.querySelector<HTMLElement>(".s-herotext")!
        const card = ref.current!.querySelector<HTMLElement>(".s-herocard")!
        // Start just below the CTA, then settle at the viewport center as before.
        const measure = () => {
            const lift = copy.offsetHeight + 48 + card.offsetHeight * 0.45 - window.innerHeight / 2 - 24
            card.style.setProperty("--lift", lift + "px")
        }
        const observer = new ResizeObserver(measure)
        observer.observe(copy)
        observer.observe(card)
        window.addEventListener("resize", measure)
        measure()
        const pin = ref.current!.querySelector<HTMLElement>(".s-heropin")!
        const fog = ref.current!.querySelector<HTMLElement>(".s-herofog")!
        const phone = window.matchMedia("(max-width: 860px)")
        let sent = ""
        const on = () => {
            const el = ref.current!
            const b = el.getBoundingClientRect()
            const p = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - window.innerHeight)))
            // The mobile card grows as text appears. Use its top, not its changing height.
            const travel = phone.matches ? -b.top / Math.max(1, card.getBoundingClientRect().top - b.top) : p
            setProgress(reduced() ? 100 : Math.round(Math.min(1, Math.max(0, travel)) * 100))
            const ps = p.toFixed(3)
            if (ps === sent) return
            sent = ps
            // --p and --pe do not inherit (see @property in the CSS), so each goes on the elements that use it
            fog.style.setProperty("--p", ps)
            copy.style.setProperty("--p", ps)
            // the card settles three quarters of the way through and holds
            const pe = Math.min(1, p * 1.35).toFixed(3)
            pin.style.setProperty("--pe", pe)
            card.style.setProperty("--pe", pe)
        }
        window.addEventListener("scroll", on, { passive: true })
        window.addEventListener("resize", on)
        on()
        return () => {
            observer.disconnect()
            window.removeEventListener("resize", measure)
            window.removeEventListener("scroll", on)
            window.removeEventListener("resize", on)
        }
    }, [])
    return (
        <section className="s-hero" ref={ref} id="top">
            <div className="s-heropin">
                <div className="s-herofog">
                    <Shader mode={0} />
                </div>
                <div className="s-wrap s-herotext">
                    <h1>
                        <span className="w" style={{ animationDelay: "0ms" }}>Interviews are <mark className="s-lime">out loud.</mark></span>{" "}
                        <span className="w dim" style={{ animationDelay: "140ms" }}>Your practice isn't.</span>
                    </h1>
                    <p className="s-sub w" style={{ animationDelay: "280ms" }}>
                        Solve a coding problem with an AI interviewer that follows your thinking, questions your
                        approach, and gives you feedback when you're done.
                    </p>
                    <div className="s-cta w" style={{ animationDelay: "380ms" }}>
                        <StartButton start={start} />
                        <button type="button" className="s-hear" onClick={hear}>
                            <span className="s-bars" aria-hidden>
                                <i /><i /><i /><i /><i />
                            </span>
                            Watch the 23-second video
                        </button>
                        {/* Saaz's wording. It says Bridge was used to get these offers, so it has to stay true of the founders. */}
                        <div className="s-offers" aria-label="Used to get offers from Stripe, Amazon and Microsoft">
                            <span className="o-label">Used to get offers from</span>
                            <ul>
                                {OFFERS.map(([name, file, h, dy]) => (
                                    <li key={name}>
                                        <img src={`/landing/logos/${file}.svg`} alt={name} style={{ "--h": h + "px", "--dy": dy + "px" } as CSSProperties} />
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
                <div className="s-herocard">
                    <div className="w" style={{ animationDelay: "520ms" }}>
                        <HeroExchange progress={progress} />
                    </div>
                </div>
            </div>
        </section>
    )
}

export function LandingPage() {
    const [scrolled, setScrolled] = useState(false)
    useSmoothScroll()
    const start = useStart()
    // Arriving at /#feedback from another page (the About page links here): go to that section.
    useEffect(() => {
        const id = window.location.hash.slice(1)
        if (!id) return
        // twice: the browser's own jump to the section can land after the first, and puts it under the nav
        const go = () => {
            const el = document.getElementById(id)
            if (el) jumpTo(el.getBoundingClientRect().top + window.scrollY - 76)
        }
        const timers = [window.setTimeout(go, 60), window.setTimeout(go, 600)]
        return () => timers.forEach((t) => window.clearTimeout(t))
    }, [])
    const listenButton = useRef<HTMLButtonElement | null>(null)
    const hear = () => {
        const el = document.getElementById("how")
        if (el) jumpTo(el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * 0.79)
        window.setTimeout(() => listenButton.current?.click(), 350)
    }
    useEffect(() => {
        const on = () => setScrolled(window.scrollY > 60)
        window.addEventListener("scroll", on, { passive: true })
        const io = new IntersectionObserver(
            (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
            { threshold: 0.15 }
        )
        document.querySelectorAll(".rv").forEach((el) => io.observe(el))
        return () => {
            window.removeEventListener("scroll", on)
            io.disconnect()
        }
    }, [])
    return (
        <div className="lp">
            <style>{BW_CSS}</style>
            <style>{CSS}</style>
            {start.error && (
                <div className="s-error" role="alert">
                    {start.error}
                </div>
            )}
            <header className={"s-nav" + (scrolled ? " scrolled" : "")}>
                <div className="s-wrap s-navin">
                    <a className="s-logo" href="#top">
                        <img src={LOGO} alt="" width="36" height="36" />
                        Bridge
                    </a>
                    {/* only links that leave the page; the page itself is one scroll */}
                    <nav>
                        <Link to="/about">About</Link>
                        {/* for people who already have an account; someone still signed in goes straight on to the app */}
                        <Link to="/login">Log in</Link>
                    </nav>
                    <StartButton start={start} />
                </div>
            </header>

            <main>
                <Hero start={start} hear={hear} />

                <section className="s-wrap s-say">
                    <p>
                        <Scrub text="You can solve it alone at your desk. Then someone asks you to explain it while you type, and it gets harder. That part takes practice too." />
                    </p>
                </section>

                <Tell playButton={listenButton} />

                <Feedback />

                <div className="s-dark">
                    <Finale start={start} />
                    <section className="s-end" id="start">
                        <div className="s-endfog">
                            <Shader mode={2} />
                        </div>
                        <div className="s-wrap s-endin">
                            <h2>
                                <Scrub text="Say it out loud before it counts." />
                            </h2>
                            <StartButton start={start} light />
                        </div>
                        <div className="s-wrap">
                            <div className="s-made">
                                <p>
                                    <span className="m-label">Who made this</span>
                                    {FOUNDERS_LINE}
                                    <Link to="/about">
                                        About us <em aria-hidden>→</em>
                                    </Link>
                                </p>
                                <ul>
                                    {FOUNDERS.map((f) => (
                                        <li key={f.name}>
                                            <img src={f.photo} alt="" width="56" height="56" loading="lazy" />
                                            <span>
                                                <b>
                                                    {f.linkedin ? (
                                                        <a href={f.linkedin} target="_blank" rel="noreferrer">
                                                            {f.name} <em aria-hidden>↗</em>
                                                        </a>
                                                    ) : (
                                                        f.name
                                                    )}
                                                </b>
                                                <i>{f.line}</i>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                        <footer className="s-wrap">
                            <span>Never shared with employers</span>
                            <span style={{ display: "flex", gap: 20 }}>
                                <Link to="/terms">Terms</Link>
                                <Link to="/privacy">Privacy</Link>
                            </span>
                        </footer>
                    </section>
                </div>
            </main>
        </div>
    )
}

const CSS = `
@media(pointer:coarse){html{scroll-behavior:smooth}}
.lp{min-height:100vh;background:#fcfcfa;color:#21201c;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.lp a{color:inherit;text-decoration:none}
.lp button{cursor:pointer}
.s-wrap{max-width:1212px;margin:0 auto;padding:0 48px;box-sizing:border-box}
.lp h1,.lp h2{font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;margin:0}
.lp h1{font-size:clamp(34px,4.6vw,52px);line-height:1.08;letter-spacing:-.52px;max-width:980px}
.lp h1 .dim{color:rgba(33,32,28,.63)}
.lp h2{font-size:clamp(30px,3.6vw,44px);line-height:1.12;letter-spacing:-.4px}
.s-sub{font-size:20px;line-height:1.4;color:rgba(33,32,28,.9);margin:12px 0 0;max-width:760px}
.s-scrub span{transition:opacity .25s linear}

.w{display:inline-block;opacity:0;transform:translateY(14px);animation:s-up .8s cubic-bezier(.2,.7,.2,1) forwards}
.lp p.w,.lp div.w{display:block}
/* Scroll-driven numbers. They do not inherit, so changing one restyles only the element it is set on, not everything inside it. */
@property --p{syntax:"<number>";inherits:false;initial-value:0}
@property --pe{syntax:"<number>";inherits:false;initial-value:0}
@property --e{syntax:"<number>";inherits:false;initial-value:1}
@keyframes s-up{to{opacity:1;transform:none}}
.rv{opacity:0;transform:translateY(18px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
.rv.in{opacity:1;transform:none}

/* nav: a plain row at the top that gathers into a floating pill once you scroll */
.s-nav{position:fixed;inset:0 0 auto;z-index:20;pointer-events:none;transition:opacity .3s,transform .3s,visibility .3s}
.s-watching .s-nav{opacity:0;transform:translateY(-12px);visibility:hidden}
.s-navin{pointer-events:auto;display:flex;align-items:center;height:68px;gap:36px;border:1px solid transparent;border-radius:999px;transition:max-width .6s cubic-bezier(.2,.7,.2,1),height .6s cubic-bezier(.2,.7,.2,1),margin .6s cubic-bezier(.2,.7,.2,1),padding .6s cubic-bezier(.2,.7,.2,1),background .4s,box-shadow .4s,border-color .4s}
.s-nav.scrolled .s-navin{max-width:680px;height:54px;margin-top:12px;padding:0 10px 0 16px;gap:22px;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);border-color:rgba(0,0,0,.06);box-shadow:0 10px 40px rgba(0,0,0,.14)}
.s-logo{display:flex;align-items:center;gap:8px;font-size:18px;margin-right:auto}
.s-logo img{display:block;width:36px;height:36px;object-fit:cover}
.s-nav nav{display:flex;gap:26px}
.s-nav nav a{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12.5px;letter-spacing:.42px;text-transform:uppercase;color:rgba(33,32,28,.7);transition:color .2s}
.s-nav nav a:hover{color:#21201c}
.s-pill{display:inline-flex;align-items:center;height:34px;padding:0 13px;border:0;border-radius:999px;background:#21201c;color:#fff;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:14px;letter-spacing:.42px;text-transform:uppercase;white-space:nowrap;transition:transform .2s,background .2s}
.s-pill:hover{background:#000;transform:translateY(-1px)}
.s-pill.light{background:#fff;color:#21201c}
.s-pill.light:hover{background:#f1f1ee}
.s-pill:disabled{opacity:.6;cursor:default;transform:none}
.s-error{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:30;padding:10px 16px;border-radius:12px;background:#21201c;color:#fff;font-size:14px;box-shadow:0 8px 30px rgba(0,0,0,.2)}
.s-shader{position:absolute;inset:0;width:100%;height:100%;z-index:-1;display:block}
.s-shader0{background:linear-gradient(135deg,#9897b4,#c9c7dc)}
.s-shader1{background:linear-gradient(#e9bdd0,#7d86cf 55%,#131f6b)}
.s-shader2{background:#161614}
.s-shader3{background:linear-gradient(#e6def1,#f8e3e2 62%,#c9c1e6)}

/* hero scene */
.s-hero{height:178vh}
.s-heropin{position:sticky;top:0;height:100vh;overflow:hidden}
.s-herofog{position:absolute;inset:0;isolation:isolate;
  -webkit-mask-image:linear-gradient(to bottom,transparent calc(40% - var(--p,0)*75%),#000 calc(92% - var(--p,0)*75%));
  mask-image:linear-gradient(to bottom,transparent calc(40% - var(--p,0)*75%),#000 calc(92% - var(--p,0)*75%))}
.s-heropin::after{--pe:inherit;content:"";position:absolute;inset:auto 0 0;height:16vh;z-index:3;pointer-events:none;background:linear-gradient(to bottom,rgba(252,252,250,0),#fcfcfa);opacity:var(--pe,0)}
.s-herotext{position:relative;z-index:1;padding-top:max(94px,12vh);opacity:calc(1 - var(--p,0)*2.8);transform:translateY(calc(var(--p,0)*-110px))}
.s-cta{display:flex!important;align-items:center;gap:16px;margin-top:30px}
.s-herotext h1{font-size:clamp(38px,5.9vw,84px);line-height:1.02;letter-spacing:-.022em;max-width:none}
.s-herotext h1 .w{display:block}
.s-herotext .s-sub{font-size:clamp(18px,1.6vw,23px);margin-top:22px;max-width:820px}
.s-herotext .s-cta{margin-top:34px;flex-wrap:wrap}
.s-cta .s-hear{display:inline-flex;align-items:center;gap:10px;height:34px;padding:0 14px 0 12px;border:1px solid rgba(33,32,28,.28);border-radius:999px;background:rgba(255,255,255,.55);font-family:"Geist Mono","JetBrains Mono",monospace;font-size:14px;letter-spacing:.42px;text-transform:uppercase;white-space:nowrap;color:#21201c;cursor:pointer;transition:border-color .2s,background .2s,transform .2s}
.s-hear:hover{border-color:#21201c;background:#e9f76a;transform:translateY(-1px)}
.s-bars{display:inline-flex;align-items:center;gap:2px;height:16px}
.s-bars i{width:2px;border-radius:2px;background:#21201c;animation:s-bar 1.5s ease-in-out infinite}
.s-bars i:nth-child(1){height:6px}
.s-bars i:nth-child(2){height:14px;animation-delay:-.4s}
.s-bars i:nth-child(3){height:9px;animation-delay:-.9s}
.s-bars i:nth-child(4){height:16px;animation-delay:-.2s}
.s-bars i:nth-child(5){height:7px;animation-delay:-.7s}
@keyframes s-bar{50%{transform:scaleY(.45)}}
@media(prefers-reduced-motion:reduce){.s-bars i{animation:none}}
@media(max-width:860px){
  .s-herotext .s-hear{order:1}
  .s-herotext .s-offers{order:2;margin-top:0}
}
.s-herocard{position:absolute;left:50%;top:50%;z-index:2;width:min(1004px,calc(100% - 96px));
  transform:translate(-50%,calc(-50% + 24px + (1 - var(--pe,0))*var(--lift,36vh))) scale(calc(.9 + var(--pe,0)*.1));
  filter:drop-shadow(0 30px 60px rgba(40,50,60,calc(.08 + var(--pe,0)*.14)))}
.h-frame{grid-template-columns:1fr!important}
.h-body{display:grid;grid-template-columns:1.2fr 1fr;height:372px}
.h-left{display:flex;flex-direction:column;border-right:1px solid rgba(0,0,0,.07);min-width:0}
.h-left .bw-editor{flex:1}
.h-right{display:flex;flex-direction:column;min-width:0}
.h-voice{display:flex;flex-direction:column;gap:10px;padding:16px;border-bottom:1px solid rgba(0,0,0,.07)}
.h-bars{display:flex;align-items:center;gap:3px;height:34px}
.h-bars i{flex:1;max-width:5px;height:30px;transform:scaleY(.1);border-radius:2px;background:#c3c6cf;transition:background .3s;animation:h-idle 1.5s ease-in-out infinite}
.h-bars.on i{background:#21201c;animation:h-bar .9s ease-in-out infinite}
.h-bars.on.you i{background:#21201c}
/* the bars are scaled, not resized: changing a height lays the page out again on every frame */
@keyframes h-bar{0%,100%{transform:scaleY(.13)}50%{transform:scaleY(1)}}
@keyframes h-idle{0%,100%{transform:scaleY(.1)}50%{transform:scaleY(.3)}}
.h-lines{flex:1;display:flex;flex-direction:column;gap:14px;padding:16px;overflow:hidden}
.h-lines .bw-line{grid-template-columns:84px 1fr}
/* once the person starts answering, the question steps back and stays back: it has been asked */
.h-lines .ice-question{transition:opacity .3s ease}
.h-lines .ice-question.past{opacity:.38}
.h-lines .bw-said{font-size:14.5px}
.h-report{margin-top:auto;padding:12px 14px;border:1px solid rgba(0,0,0,.08);border-radius:10px;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.06);display:flex;flex-direction:column;gap:5px;animation:bw-in .5s ease both}
.h-report p{margin:0;font-family:"DM Sans",sans-serif;font-size:13.5px;font-weight:500;line-height:1.4;color:#111}

/* the statement */
.s-offers{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:9px}
.o-label{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;letter-spacing:.6px;text-transform:uppercase;color:rgba(33,32,28,.5)}
.s-offers ul{display:flex;align-items:center;gap:8px 34px;list-style:none;margin:0;padding:0}
.s-offers li{display:flex;align-items:center}
/* one ink colour for all four, so they sit with the page instead of bringing four brand palettes */
.s-offers img{display:block;width:auto;height:calc(var(--h)*var(--k,1));margin-top:calc(var(--dy)*var(--k,1));filter:brightness(0);opacity:.6}
.s-say{padding-top:15vh;padding-bottom:17vh}
.s-say p{margin:0;max-width:1000px;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:clamp(28px,4.3vw,58px);line-height:1.12;letter-spacing:-.02em}

/* the same 40 minutes, twice: a full screen that opens up as it arrives */
.s-twice{height:310vh}
.s-pin{position:sticky;top:0;height:100vh}
/* the next section slides up over the last 44px of this one (its rounded top), so the scene runs
   44px past the bottom of the screen and keeps its timeline clear of that overlap */
.s-twice .s-pin{height:calc(100vh + 44px)}
.s-twice .s-dusk{padding-bottom:74px}
.s-dusk{position:relative;isolation:isolate;overflow:hidden;height:100%;box-sizing:border-box;display:flex;flex-direction:column;color:#fff;
  padding:96px max(48px,calc((100vw - 1116px)/2)) 30px;
  clip-path:inset(calc((1 - var(--e,1))*8vh) calc((1 - var(--e,1))*48px) 0 round calc((1 - var(--e,1))*44px))}
.s-dusk::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(rgba(30,24,70,.5),rgba(12,16,58,.62))}
  opacity:0;transform:translateY(14px);transition:opacity .45s ease,transform .45s ease;pointer-events:none}
/* where the board shows, lift the code so the pair sits in the middle together */
.t-track{position:relative;height:40px;margin-top:24px;border-top:1px solid rgba(255,255,255,.35);
  background:repeating-linear-gradient(to right,rgba(255,255,255,.28) 0 1px,transparent 1px 2.5%) top left/100% 5px no-repeat}
.t-fill{position:absolute;top:-1px;left:0;height:1px;background:#fff}
.t-tick{position:absolute;top:0;padding:14px 0 0;background:none;border:0;font-family:"JetBrains Mono",monospace;font-size:11px;color:rgba(255,255,255,.55);transition:color .3s}
.t-tick::before{content:"";position:absolute;top:-5px;left:0;width:1px;height:12px;background:currentColor}
.t-tick.on,.t-tick:hover{color:#fff}

/* try: a sheet of fog that slides up over the mountains */
.s-try{position:relative;z-index:2;isolation:isolate;overflow:clip;background:#e3e0ee;margin-top:-44px;padding:150px 0 158px;border-radius:44px 44px 0 0;
  box-sizing:border-box;min-height:calc(100vh + 88px);display:flex;flex-direction:column;justify-content:center}
.s-try>.s-wrap{width:100%}
/* feedback: an ordinary scrolling scene. The picks and the report sit side by side, and the
   story carries on down the right-hand column under the report */
.f-sky{position:sticky;top:0;height:100vh;margin:-150px 0 calc(150px - 100vh);z-index:-1;pointer-events:none}
.s-try{display:block;min-height:0}
.f-grid{display:grid;grid-template-columns:42% 50%;gap:8%;align-items:center}
.f-h1{margin-bottom:38px!important}
.f-more{grid-template-columns:50% 42%;align-items:center;margin-top:clamp(96px,14vh,140px);scroll-margin-top:120px}
.f-memory{grid-column:2;grid-row:1}
.f-flow{display:grid;grid-column:1;grid-row:1;min-width:0}
.f-ridge{display:block;width:100%;margin-bottom:18px;mask-image:linear-gradient(90deg,transparent,#000 13% 87%,transparent)}
.f-more .dim{display:block;color:#666475}
.f-step{min-width:0}
.f-sheet{max-width:520px}
.f-picks{display:flex;flex-direction:column}
.f-pick{display:flex;align-items:baseline;gap:22px;width:100%;padding:22px 0;border:0;border-top:1px solid rgba(33,32,28,.14);background:none;text-align:left;cursor:pointer;
  font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:clamp(22px,2.5vw,34px);line-height:1.15;letter-spacing:-.015em;color:#575564;transition:color .25s}
.f-pick:last-of-type{border-bottom:1px solid rgba(33,32,28,.14)}
.f-pick::after{content:"→";margin-left:auto;font-size:.72em;opacity:.48;transition:transform .2s}
.f-pick:hover,.f-pick.on::after{color:#21201c}
.f-pick:hover::after,.f-pick.on::after{transform:translateX(3px);opacity:1}
.f-pick.on{color:#21201c}
.f-pick:focus-visible{outline:2px solid #21201c;outline-offset:4px}
.f-no{flex:none;width:9px;height:9px;border-radius:50%;box-sizing:border-box;border:1.5px solid rgba(33,32,28,.3);transform:translateY(-.28em)}
.f-pick.on .f-no{background:#dff23c;border-color:#21201c}
.f-sheet{position:relative;background:#fff;border:1px solid rgba(33,32,28,.07);border-radius:20px;box-shadow:0 24px 60px rgba(40,36,80,.11);padding:24px 28px 28px;min-width:0}
.f-top{display:flex;justify-content:space-between;align-items:center}
.f-area,.f-eg,.f-next span{font:11px "Geist Mono",monospace;letter-spacing:.6px;text-transform:uppercase;color:rgba(33,32,28,.55)}
.f-proof{height:112px;margin:20px 0 14px;display:flex;flex-direction:column;animation:bw-in .4s ease both}
.f-mark{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;letter-spacing:.4px;text-transform:uppercase;color:#21201c;margin-bottom:12px;background:#dff23c;align-self:flex-start;padding:2px 6px;border-radius:4px}
.f-strip{flex:1;display:flex;align-items:center;gap:3px}
.f-strip i{flex:1;min-height:3px;border-radius:2px;background:rgba(33,32,28,.14)}
.f-strip i.in{background:#21201c}
.f-rows{flex:1;display:flex;flex-direction:column;justify-content:space-between;font-family:"DM Sans",sans-serif;font-size:14.5px;color:rgba(33,32,28,.55)}
.f-rows>div{display:flex;align-items:center;gap:10px;height:28px;padding:0 10px;border-radius:7px;white-space:pre}
.f-rows>div.in{background:#dff23c;color:#21201c}
.f-rows i{width:7px;height:7px;border-radius:50%;border:1.5px solid #21201c;box-sizing:border-box}
.f-rows i.ok{border-color:rgba(33,32,28,.3);background:rgba(33,32,28,.3)}
.f-rows b{margin-left:auto;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;font-weight:400;letter-spacing:.3px;color:#5b5c6a}
.f-rows>div.in b{color:#21201c}
.f-code{font-family:"JetBrains Mono","Geist Mono",monospace;font-size:13px;font-variant-ligatures:none}
.f-coach{animation:bw-in .35s ease both}
.f-quote{margin:0;color:rgba(33,32,28,.58);font-size:14px;line-height:1.45}
.f-explanation{margin:12px 0 0;font-size:16px;line-height:1.45}
.f-next{margin:18px 0 0;padding-top:16px;border-top:1px solid rgba(33,32,28,.1);font:500 clamp(20px,1.7vw,23px)/1.26 "Inter Display",Inter,sans-serif;letter-spacing:-.015em;color:#21201c}
.f-next span{display:table;margin-bottom:9px;color:#21201c;padding:2px 6px;border-radius:4px;background:#dff23c}
.bw-bare{position:relative}

/* the dark end */
.s-dark{position:relative;z-index:3;margin-top:-44px;border-radius:44px 44px 0 0;background:#161614;color:#fff}
.s-dark .s-sub{color:rgba(255,255,255,.66)}
.s-finale{height:338vh}
.r-pin{position:sticky;top:0;height:100vh;overflow:hidden;isolation:isolate;border-radius:44px 44px 0 0;cursor:grab;user-select:none;touch-action:pan-y}
.r-pin:active{cursor:grabbing}
/* as the wall blurs away its lower part fades to nothing, so the bottom edge of the pinned scene never shows as a line across the fog below */
.r-pin{-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - var(--out,0)*70%),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - var(--out,0)*70%),transparent)}
.r-stage{position:absolute;inset:0;perspective:1000px;opacity:calc(1 - var(--out,0)*.7);filter:blur(calc(var(--out,0)*14px));transform:scale(calc(1 + var(--out,0)*.3))}
.r-tilt{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;
  transform:scale(var(--rs,1)) rotateX(-50deg)}
.r-ring,.r-spoke,.r-card{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}
/* the script in Finale turns the ring, leans the view and places, fades, blurs and shades each card */
.r-hint i{font-style:normal}
.r-hint u{display:none;text-decoration:none}
@media(hover:none){.r-hint i{display:none}.r-hint u{display:inline}}
.r-hint{max-width:calc(100% - 32px);box-sizing:border-box;position:absolute;left:50%;bottom:26px;transform:translateX(-50%) translateY(calc((1 - var(--hint,0))*10px));opacity:var(--hint,0);pointer-events:none;padding:10px 16px;border-radius:999px;background:rgba(255,255,255,.1);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);color:rgba(255,255,255,.86);font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11.5px;letter-spacing:.5px;text-transform:uppercase;white-space:nowrap}
/* a problem card: a flat white sheet in the hero card's ink and type, no glow or glass, with the company first */
.s-finale{--cb:#1f1f1c;--ci:#fff;--cd:rgba(255,255,255,.5);--cs:rgba(255,255,255,.74);--cl:rgba(255,255,255,.14);--ca:#21201c;--ah:#dff23c;--at:#21201c}
.r-face{cursor:pointer;position:absolute;left:-95px;top:-135px;width:190px;height:270px;box-sizing:border-box;padding:13px 14px;border-radius:10px;display:flex;flex-direction:column;overflow:hidden;
  -webkit-backface-visibility:hidden;backface-visibility:hidden;background:var(--cb);color:var(--ci)}
.r-face.back{transform:rotateY(180deg)}
.r-art{display:block;margin-top:6px}
.r-face.art .r-title{margin-top:10px;font-size:19px}
.r-art svg{display:block;width:100%;height:auto;overflow:visible;font-family:"JetBrains Mono",monospace}
.r-ex[hidden]{display:none}
.r-face.art .r-asked{margin-top:auto}
.r-head{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:22px}
.r-asked{font-family:"DM Sans",sans-serif;font-size:14.5px;font-weight:600;line-height:1;letter-spacing:-.2px;white-space:nowrap}
.r-level,.r-lc{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:9px;letter-spacing:.7px;text-transform:uppercase;white-space:nowrap;color:var(--cd)}
.r-lc{margin-top:7px;white-space:normal;line-height:1.5}
.r-title{margin-top:14px;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:21px;line-height:1.08;letter-spacing:-.5px}
.r-say{margin-top:9px;font-family:"DM Sans",sans-serif;font-size:11.5px;line-height:1.36;color:var(--cs)}
.r-ex{margin-top:auto;display:flex;flex-direction:column;gap:3px;padding-top:9px;border-top:1px solid var(--cl);font-family:"JetBrains Mono",monospace;font-size:9.5px;line-height:1.45;overflow-wrap:anywhere;color:var(--cs)}
.r-ex i{font-style:normal;color:var(--cd)}
.r-out{color:var(--ca)}
.r-mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(calc(.9 + var(--txt,1)*.1));opacity:var(--txt,1);width:min(430px,calc(100% - 48px));display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;pointer-events:none}
.r-mid h2{font-size:clamp(24px,2.6vw,34px)}
.r-mid h2 .dim{color:rgba(255,255,255,.5)}
.r-count{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:rgba(255,255,255,.6)}
.s-end{position:relative;z-index:1;isolation:isolate;margin-top:-34vh;min-height:118vh;display:flex;flex-direction:column;justify-content:flex-end}
.s-endfog{position:absolute;inset:0;z-index:-1;isolation:isolate;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 38%);mask-image:linear-gradient(to bottom,transparent 0,#000 38%)}
.s-endin{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:26px;padding-top:44vh;padding-bottom:16vh}
.s-end h2{font-size:clamp(38px,6.6vw,88px);letter-spacing:-.03em;line-height:1.02;max-width:900px}
.s-made{display:flex;align-items:center;justify-content:space-between;gap:24px 48px;flex-wrap:wrap;padding:26px 0 24px;border-top:1px solid rgba(255,255,255,.14)}
.s-made p{margin:0;max-width:360px;font-size:17px;line-height:1.35;color:rgba(255,255,255,.9)}
.s-made .m-label{display:block;margin-bottom:8px;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.42px;text-transform:uppercase;color:rgba(255,255,255,.5)}
.s-made p a{display:block;width:fit-content;margin-top:10px;font-size:14px;color:rgba(255,255,255,.6);transition:color .2s}
.s-made p a:hover{color:#fff}
.s-made p em{font-style:normal}
.s-made ul{display:flex;gap:18px 44px;flex-wrap:wrap;list-style:none;margin:0;padding:0}
.s-made li{display:flex;align-items:center;gap:14px}
.s-made img{display:block;width:56px;height:56px;border-radius:14px;object-fit:cover;object-position:50% 28%;filter:grayscale(1) contrast(1.06)}
.s-made b{display:block;font-weight:500;font-size:16px;line-height:1.25}
.s-made b em{font-style:normal;font-size:13px;color:rgba(255,255,255,.5);transition:color .2s}
.s-made b a:hover{text-decoration:underline;text-underline-offset:3px}
.s-made b a:hover em{color:#fff}
.s-made i{display:block;white-space:pre-line;margin-top:3px;font-style:normal;font-size:14px;line-height:1.3;color:rgba(255,255,255,.6)}
@media(max-width:760px){.s-made{flex-direction:column;align-items:flex-start}.s-made ul{flex-direction:column}}
.lp footer a{color:rgba(255,255,255,.82);text-decoration:underline;text-underline-offset:3px}
.lp footer a:hover{color:#fff}
.lp footer{width:100%;display:flex;justify-content:space-between;gap:20px;padding-top:28px;padding-bottom:36px;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.42px;text-transform:uppercase;color:rgba(255,255,255,.5)}

@media(max-width:1400px){.r-tilt{--rs:.82}}
@media(max-width:520px){.s-nav .more{display:none}.s-nav nav{gap:14px}.s-nav .s-navin{gap:14px}}
@media(max-width:860px){
  .s-wrap{padding:0 16px}
  .s-navin{gap:18px}
  .s-logo{flex-shrink:0}
  .s-navin .s-pill{height:32px;padding:0 11px;font-size:12px}
  .s-nav nav a{white-space:nowrap}
  .s-nav.scrolled .s-navin{max-width:calc(100% - 24px);gap:14px}
  .s-sub{font-size:17px}
  .s-hero{height:auto}
  .s-heropin::after{display:none}
  .s-heropin{position:static;height:auto;overflow:visible;padding-bottom:36px}
  .s-herofog{-webkit-mask-image:linear-gradient(to bottom,transparent 170px,#000 520px);mask-image:linear-gradient(to bottom,transparent 170px,#000 520px)}
  .s-herotext{padding-top:86px;opacity:1;transform:none}
  .s-herocard{position:relative;left:auto;top:auto;width:auto;margin:24px 12px 0;transform:none}
  .h-body{grid-template-columns:minmax(0,1fr);height:auto;align-items:start}
  .h-left{border-right:0;border-bottom:1px solid rgba(0,0,0,.07)}
  .h-right,.h-lines{display:contents}
  .h-voice{order:-2;flex-direction:row;align-items:center;padding:10px 14px;border-bottom:0}
  .h-bars{height:28px;flex:1;justify-content:flex-end}
  .h-lines .bw-line{grid-template-columns:1fr;gap:4px;padding:12px 14px}
  .h-lines .bw-who{flex-direction:row;gap:8px}
  .h-body{grid-template-rows:auto auto auto minmax(92px,auto) minmax(140px,auto)}
  .h-lines .bw-line:first-child{order:-1;padding-top:0;border-bottom:1px solid rgba(0,0,0,.07)}
  .h-report{margin:10px}
  .s-say{padding-top:90px;padding-bottom:110px}
  .s-cta{flex-wrap:wrap}
  .s-offers{margin:18px 0 0;width:100%;align-items:flex-start}
  .s-offers ul{gap:6px 18px}
  .s-offers{--k:.74}
  .s-dusk{padding:84px 16px 20px}
  /* no room under the code on a narrow screen: the board sits just above it instead */
  .t-tick{font-size:9.5px}
  .s-try{padding:90px 0 120px;border-radius:28px 28px 0 0;margin-top:-28px}
  .f-sky{margin:-90px 0 calc(90px - 100vh)}
  .f-grid{grid-template-columns:1fr;gap:40px}
  .f-h1{margin-bottom:26px!important}
  .f-more{margin-top:90px;gap:20px}
  .f-memory,.f-flow{grid-column:auto;grid-row:auto}
  .f-pick{padding:16px 0;gap:14px;font-size:clamp(17px,4.9vw,22px)}
  .f-sheet{padding:22px 18px 24px}
  .f-strip{gap:2px}
  .f-rows{font-size:13px}
  .f-rows b{font-size:10px}
  .f-sheet::after{height:116px;background:linear-gradient(#8177ed,transparent)}
  .f-rows>div{padding:0 4px;gap:5px}
  .f-code{font-size:clamp(9px,2.9vw,12px)}
  .s-dark{border-radius:28px 28px 0 0;margin-top:-28px}
  .r-pin{border-radius:28px 28px 0 0}
  .r-tilt{--rs:.46}
  .r-mid{width:min(230px,calc(100% - 48px))}
  .r-mid h2{font-size:20px}
}
@media(prefers-reduced-motion:reduce){.w,.rv{opacity:1;transform:none;animation:none;transition:none}.h-bars i{animation:none}html{scroll-behavior:auto}}
/* Lime accent. Lime is only ever a fill with ink text on it. */
.s-lime{background:none;color:inherit;padding:0 .1em;margin:0 -.1em;border-radius:.12em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.s-lime{background:#dff23c}
/* selected text is lime; on a lime element it flips to ink, so a selection always shows */
.lp ::selection{background:#dff23c;color:#21201c}
.lp :is(.s-lime,.s-hear,.s-tellplay,.s-tellsay h2,.f-no,.f-mark,.f-rows>div.in,.f-next span,.r-asked,.bw-ln.hot,.bw-ln.ok,.bw-cite span,.h-voice .bw-label,.a3-liveask)::selection,.lp :is(.s-lime,.s-hear,.s-tellplay,.s-tellsay h2,.f-no,.f-mark,.f-rows>div.in,.f-next span,.r-asked,.bw-ln.hot,.bw-ln.ok,.bw-cite span,.h-voice .bw-label,.a3-liveask) ::selection{background:#21201c;color:#dff23c}
.s-cta .s-hear{border-color:#21201c;background:#dff23c}
.s-tell{height:290vh}
.s-tell .s-pin{height:calc(100vh + 44px)}
.s-tell .s-dusk{padding:0}
.s-tellscreen{position:absolute;left:50%;top:50vh;width:min(100vw,calc(100vh * 16 / 9));overflow:hidden;box-shadow:0 40px 120px rgba(8,10,40,.55),0 0 0 1px rgba(255,255,255,.2);will-change:transform}
.s-tellvideo{position:absolute;inset:0;opacity:0;pointer-events:none;transition:opacity .35s}
.s-tellvideo.on{opacity:1;pointer-events:auto}
.s-tellplay{position:absolute;left:50%;top:50%;z-index:2;display:flex;align-items:center;gap:14px;padding:18px 28px 18px 24px;border:1px solid #21201c;border-radius:999px;background:#dff23c;color:#21201c;font:15px "Geist Mono","JetBrains Mono",monospace;letter-spacing:.5px;text-transform:uppercase;white-space:nowrap;cursor:pointer;box-shadow:0 20px 60px rgba(33,32,28,.3);opacity:0;pointer-events:none;transform:translate(-50%,-50%) scale(.92);transition:opacity .3s,transform .35s cubic-bezier(.2,.9,.25,1.2)}
.s-tellplay.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%)}
.s-tellplay i{width:0;height:0;border-style:solid;border-width:8px 0 8px 13px;border-color:transparent transparent transparent #21201c}
.s-tellvideo video{display:block;width:100%;height:100%;object-fit:contain;background:#f7f7f4}
.s-tellsay{position:absolute;left:max(32px,5vw);bottom:calc(44px + 7vh);z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:16px;transition:opacity .3s,transform .3s}
.s-tellsay.off{opacity:0;transform:translateY(16px);pointer-events:none}
.lp .s-tellsay h2{max-width:none;padding:.14em .32em .2em;border-radius:.2em;background:#dff23c;color:#21201c;font-size:clamp(34px,5.6vw,92px);line-height:1;letter-spacing:-.03em;box-shadow:0 24px 70px rgba(8,10,40,.4);animation:s-tellin .45s cubic-bezier(.2,.9,.25,1.15) both}
@keyframes s-tellin{from{opacity:0;transform:translateY(26px) scale(.94)}}
.s-tellfoot{display:flex;align-items:center;gap:20px;padding:8px 14px;border-radius:999px;background:rgba(22,22,20,.78);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.s-tellticks{display:flex;gap:6px}
.s-tellticks i{width:22px;height:3px;border-radius:2px;background:rgba(255,255,255,.3);transition:background .3s,width .3s}
.s-tellticks i.on{width:44px;background:#dff23c}
.s-tellfoot button{padding:0;border:0;background:none;color:#fff;font:inherit;font-size:14px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
@media(max-width:860px){.s-tellsay{left:16px;bottom:calc(44px + 5vh)}}
@media(max-width:700px){
.s-tellscreen{width:92vw}
.s-tellplay{gap:10px;padding:14px 18px 14px 16px;font-size:12px}
.s-tellplay span{display:none}
.s-tellvideo video{background:#1b1b19}
.s-tellfoot{gap:12px}
}
.s-videobox{aspect-ratio:16/9;border-radius:20px;background:rgba(255,255,255,.08)}
.h-bars.on.you i{background:#7d7c76}
/* the ridge drawing is ink lines, not indigo */
.f-ridge path{stroke:#21201c}
/* the stacked interviews: area names along the bottom, a lime band behind the weak one */
.f-stack{mask-image:linear-gradient(90deg,transparent,#000 9% 91%,transparent)}
.f-dip{fill:#dff23c}
.f-axis{font:500 9.5px "Geist Mono","JetBrains Mono",monospace;letter-spacing:.3px;text-transform:uppercase;fill:rgba(33,32,28,.5)}
.f-axis.on{fill:#21201c;font-weight:600}
@media(max-width:860px){.f-axis:not(.on){display:none}.f-axis{font-size:15px}}
.f-rows i.ok{border-color:rgba(33,32,28,.3)}
/* the problem cards are dark, without glow or glass */
.r-face{box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.r-out{color:#fff}
.r-head{display:contents}
.r-level{min-height:22px;display:flex;align-items:center}
.r-asked{order:9;align-self:flex-start;margin-top:9px;padding:3px 6px;border-radius:4px;background:#dff23c;color:#21201c;font-size:11px;letter-spacing:0}
/* With lime the violet backdrops go: the demo sits on ink, the feedback section on warm grey. */

`
