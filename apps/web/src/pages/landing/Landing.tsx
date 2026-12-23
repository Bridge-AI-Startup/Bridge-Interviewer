// The landing page at "/". Live shader backdrops, a hero that plays by itself,
// a section the scroll drives, the clickable walkthrough, and a shelf of real
// problems. Every Start button opens a real coding interview.
import { useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
import { CODE, hl, reduced } from "./code";
import { useStart, type Start } from "./useStart";
import { Line, Walkthrough } from "./Walkthrough";

/* ------------------------------------------------------------------ */
/* Smooth scrolling: the wheel sets a target and the page eases to it. */
/* Off for touch screens and for people who ask for reduced motion.    */
/* ------------------------------------------------------------------ */

let smoothTo = (y: number) => window.scrollTo({ top: y, behavior: "smooth" })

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
/* 0 grey-teal fog, 1 dusk mountains, 2 dark swirl, 3 pale lilac fog   */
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
  } else {
    vec2 q=p*1.5+m*.18;
    float w=fbm(q+vec2(t*.030,t*.020));
    float f=fbm(q*1.3+w*1.7+vec2(-t*.020,t*.016));
    if(mode<.5){
      c=mix(vec3(.47,.54,.60),vec3(.79,.87,.87),smoothstep(.22,.78,f));
      c=mix(c,vec3(.63,.71,.75),w*.45);
    } else if(mode<2.5){
      c=mix(vec3(.085,.085,.08),vec3(.15,.19,.19),f);
      float band=smoothstep(.44,.58,f)*smoothstep(.74,.58,f);
      c+=vec3(.80,.48,.58)*pow(band,4.)*.32+vec3(.30,.58,.58)*pow(w,3.)*.45;
    } else {
      c=mix(vec3(.76,.74,.86),vec3(.95,.90,.92),smoothstep(.25,.75,f));
      c=mix(c,vec3(.80,.84,.92),w*.5);
    }
  }
  c+=(h(gl_FragCoord.xy+fract(t))-.5)*.035;
  gl_FragColor=vec4(c,1.);
}`

function Shader({ mode, scroll }: { mode: number; scroll?: MutableRefObject<number> }) {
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
/* Hero: one exchange that plays by itself and loops                   */
/* ------------------------------------------------------------------ */

function HeroLoop() {
    const [k, setK] = useState(0)
    return <HeroRun key={k} onEnd={() => setK(k + 1)} />
}

function HeroRun({ onEnd }: { onEnd: () => void }) {
    const [still] = useState(reduced)
    const [shown, setShown] = useState(still ? CODE.length : 0)
    // 0 typing, 1 interviewer asks, 2 pause, 3 you answer, 4 tests, 5 report, then loop
    const [p, setP] = useState(still ? 5 : 0)
    const [ran, setRan] = useState(still ? 3 : -1)

    useEffect(() => {
        if (shown >= CODE.length) return
        const t = setTimeout(() => {
            setShown(shown + 1)
            if (shown + 1 >= CODE.length) setP(1)
        }, 190)
        return () => clearTimeout(t)
    }, [shown])
    useEffect(() => {
        if (still) return
        let t: ReturnType<typeof setTimeout> | undefined
        if (p === 2) t = setTimeout(() => setP(3), 1200)
        if (p === 4) t = setTimeout(() => setRan(0), 250)
        if (p === 5) t = setTimeout(onEnd, 4200)
        return () => clearTimeout(t)
    }, [p, still, onEnd])
    useEffect(() => {
        if (ran < 0 || still) return
        if (ran >= 3) {
            const t = setTimeout(() => setP(5), 500)
            return () => clearTimeout(t)
        }
        const t = setTimeout(() => setRan(ran + 1), 420)
        return () => clearTimeout(t)
    }, [ran, still])

    const fixed = p >= 3
    const speaking = p === 1 || p === 3
    const clock = p === 0 ? "12:" + String(31 + shown).padStart(2, "0") : p < 3 ? "12:44" : p < 5 ? "12:58" : "19:40"

    return (
        <div className="bw-root">
            <div className="bw-frame h-frame">
                <div className="bw-room">
                    <div className="bw-bar">
                        <span className="bw-dot" />
                        <span className="bw-name">Merge Slots</span>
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
                                            "bw-ln" + (i < shown ? " in" : "") + (i === 6 && p >= 1 ? (fixed ? " ok" : " hot") : "")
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
                                {p >= 1 && (
                                    <Line
                                        who="Interviewer"
                                        t="12:44"
                                        text="Look at line 7. What happens if one slot ends at 3 and the next one starts at 3?"
                                        live={p === 1}
                                        onDone={() => setP(2)}
                                    />
                                )}
                                {p >= 3 && (
                                    <Line
                                        who="You"
                                        t="12:58"
                                        text="They touch, so they should merge. Less than or equal."
                                        live={p === 3}
                                        onDone={() => setP(4)}
                                    />
                                )}
                                {p === 5 && (
                                    <div className="h-report">
                                        <div className="bw-rowhead">
                                            <span className="bw-area">From your report</span>
                                            <span className="bw-score mid">3/5</span>
                                        </div>
                                        <p>Missed slots that touch. Fixed it as soon as it was asked about.</p>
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
/* The same 40 minutes, twice. The page scroll is the clock.           */
/* ------------------------------------------------------------------ */

const MOMENTS = [
    {
        t: 0,
        skill: "Starting",
        silent: "You open a problem and start reading.",
        ask: "Hi. Today's problem is about merging time slots. Read it, then tell me how you'd start.",
        you: "",
    },
    {
        t: 130,
        skill: "Explaining your approach",
        silent: "You start typing. Nobody asks what you're thinking.",
        ask: "Before you write anything, how would you approach this?",
        you: "Sort by start time, then merge in one pass.",
    },
    {
        t: 764,
        skill: "Debugging out loud",
        silent: "You write line 7. The bug stays in.",
        ask: "Look at line 7. What if one slot ends at 3 and the next one starts at 3?",
        you: "They touch, so they should merge.",
    },
    {
        t: 1290,
        skill: "Using a hint",
        silent: "Stuck. You open the solutions tab.",
        ask: "Try the smallest input that breaks it. What do you get for [[1,3],[3,5]]?",
        you: "Two slots. It should be one. I see it.",
    },
    {
        t: 2400,
        skill: "Feedback",
        silent: "Tests pass. You close the tab.",
        ask: "",
        you: "",
    },
]

const mmss = (s: number) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(Math.floor(s % 60)).padStart(2, "0")

function Twice() {
    const wrap = useRef<HTMLDivElement>(null)
    const prog = useRef(0)
    const [v, setV] = useState(0)
    useEffect(() => {
        const on = () => {
            const el = wrap.current!
            const b = el.getBoundingClientRect()
            const total = b.height - window.innerHeight
            const x = Math.min(1, Math.max(0, -b.top / total))
            // 0 while the section is still below the screen, 1 once it fills it
            el.style.setProperty("--e", Math.min(1, Math.max(0, 1 - b.top / window.innerHeight)).toFixed(3))
            prog.current = x
            setV(x)
        }
        window.addEventListener("scroll", on, { passive: true })
        window.addEventListener("resize", on)
        on()
        return () => {
            window.removeEventListener("scroll", on)
            window.removeEventListener("resize", on)
        }
    }, [])
    const N = MOMENTS.length
    const seg = Math.min(N - 1, Math.floor(v * N))
    const f = Math.min(1, v * N - seg)
    const mo = MOMENTS[seg]!
    const next = MOMENTS[Math.min(N - 1, seg + 1)]!.t
    // the clock sits on a moment for the first 60% of its stretch, then runs to the next
    const run = Math.max(0, (f - 0.6) / 0.4)
    const secs = mo.t + (next - mo.t) * run * run
    const jump = (i: number) => {
        const b = wrap.current!.getBoundingClientRect()
        const total = b.height - window.innerHeight
        smoothTo(window.scrollY + b.top + (total * (i + 0.25)) / N)
    }
    return (
        <section className="s-twice" ref={wrap} id="how">
            <div className="s-pin">
                <div className="s-dusk">
                    <Shader mode={1} scroll={prog} />
                    <div className="t-top">
                        <div>
                            <h2>The same 40 minutes, twice.</h2>
                            <p className="t-hint">Scroll to move the clock</p>
                        </div>
                        <span className="t-count">
                            {String(seg + 1).padStart(2, "0")} / {String(N).padStart(2, "0")}
                        </span>
                    </div>
                    <span className="t-num">{mmss(secs)}</span>
                    <div className="t-cards bw-root">
                            <div className="t-card t-silent">
                                <div className="bw-label">On your own, in silence</div>
                                <p key={seg}>{mo.silent}</p>
                            </div>
                            <div className="t-card t-loud">
                                <div className="t-loudhead">
                                    <div className="bw-label">With Bridge, out loud</div>
                                    <span className="t-skill" key={seg}>
                                        {mo.skill}
                                    </span>
                                </div>
                                <div className="t-lines" key={seg}>
                                    {mo.ask ? (
                                        <>
                                            <Line who="Interviewer" t={mmss(mo.t)} text={mo.ask} />
                                            {mo.you && <Line who="You" t={mmss(mo.t + 14)} text={mo.you} />}
                                        </>
                                    ) : (
                                        <div className="h-report t-report">
                                            <div className="bw-rowhead">
                                                <span className="bw-area">Your report · Correctness</span>
                                                <span className="bw-score mid">3/5</span>
                                            </div>
                                            <p>Missed slots that touch. Fixed it as soon as it was asked about.</p>
                                            <div className="bw-cite">
                                                <span>12:58</span> “They touch, so they should merge.”
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="t-track">
                            <div className="t-fill" style={{ width: v * 100 + "%" }} />
                            {MOMENTS.map((m, i) => (
                                <button
                                    key={m.t}
                                    className={"t-tick" + (i === seg ? " on" : "")}
                                    style={{ left: (i / N) * 100 + "%" }}
                                    onClick={() => jump(i)}
                                >
                                    {mmss(m.t)}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
        </section>
    )
}

/* ------------------------------------------------------------------ */
/* A shelf of real problems you can drag                               */
/* ------------------------------------------------------------------ */

// Titles and function names are the real ones in apps/server/src/problems.
const PROBLEMS: [string, string, string][] = [
    ["Pair Sum", "Easy", "pair_sum(nums, target)"],
    ["Count the Pairs", "Follow-up", "count_pairs(nums, target)"],
    ["Merge Bookings", "Medium", "merge_intervals(intervals)"],
    ["Rooms Needed", "Follow-up", "rooms_needed(intervals)"],
    ["Rainwater Wall", "Hard", "trapped_water(heights)"],
    ["Balanced Brackets", "Easy", "is_balanced(s)"],
    ["Where It Breaks", "Follow-up", "first_unbalanced(s)"],
    ["Anagram Groups", "Medium", "group_anagrams(words)"],
    ["Anagrams Inside a Text", "Follow-up", "find_anagrams(text, word)"],
    ["Longest Run", "Easy", "longest_run(nums)"],
    ["Every Run", "Follow-up", "run_lengths(nums)"],
    ["Shortest Covering Window", "Hard", "shortest_window(s, t)"],
    ["Count the Covering Windows", "Follow-up", "count_covering_windows(s, t)"],
    ["Longest Unique Stretch", "Medium", "longest_unique(s)"],
    ["At Most K Different", "Follow-up", "longest_k_distinct(s, k)"],
    ["Largest Number", "Easy", "largest_number(nums)"],
    ["Second Largest", "Follow-up", "second_largest(nums)"],
    ["Top K", "Follow-up", "largest_k(nums, k)"],
    ["Everyone Else's Product", "Medium", "products_except_self(nums)"],
    ["Skip the Neighbours Too", "Follow-up", "products_except_neighbours(nums)"],
    ["Window Peaks", "Hard", "window_maximums(nums, k)"],
    ["Window Spread", "Follow-up", "window_spreads(nums, k)"],
    ["Largest Pool", "Follow-up", "largest_pool(heights)"],
]

// The finale, pinned for a few screens. Cards stand in a ring around the heading. Scrolling
// drops you into the ring: the cards turn to face you and open into a curved wall, then
// the wall gives way to the closing line.
const sstep = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
}

function Finale() {
    const wrap = useRef<HTMLElement>(null)
    const drag = useRef<{ last: number } | null>(null)
    const push = useRef(0)
    const morph = useRef(0)
    useEffect(() => {
        const el = wrap.current!
        let raf = 0, on = false, angle = 0, t0 = 0, y0 = window.scrollY
        const still = reduced()
        const cardEls = Array.from(el.querySelectorAll<HTMLElement>(".r-card"))
        const blurs: number[] = []
        let lastBl = 0
        const tick = (t: number) => {
            const dt = Math.min(64, t - (t0 || t))
            t0 = t
            const y = window.scrollY
            push.current += (y - y0) * 0.01
            y0 = y
            const b = el.getBoundingClientRect()
            const p = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - window.innerHeight)))
            const m = sstep(0.1, 0.5, p)
            morph.current = m
            angle += (still ? 0 : dt * 0.004 * (1 - m * 0.6)) + push.current
            push.current *= Math.pow(0.92, dt / 16)
            const s = el.style
            s.setProperty("--spin", angle.toFixed(2) + "deg")
            s.setProperty("--m", m.toFixed(4))
            s.setProperty("--txt", (1 - sstep(0.06, 0.2, p)).toFixed(3))
            // the edges of the wall go soft first, then the whole of it
            const bl = sstep(0.4, 0.8, p), out = sstep(0.72, 1, p)
            s.setProperty("--out", out.toFixed(3))
            // each card blurs by how far round the wall it is from the middle of the view
            if (bl !== lastBl || bl > 0) {
                lastBl = bl
                const n = cardEls.length
                for (let i = 0; i < n; i++) {
                    let d = Math.abs((((i * 360) / n + angle - 90) % 360 + 540) % 360 - 180)
                    d = Math.max(0, d - 11 * (1 - out))
                    const px = d > 75 ? 0 : Math.min(16, Math.round(bl * d * 0.5) / 2)
                    if (blurs[i] !== px) {
                        blurs[i] = px
                        cardEls[i]!.style.setProperty("--b", px + "px")
                    }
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
        }
    }, [])
    const down = (e: ReactPointerEvent) => {
        if (e.pointerType !== "mouse") return
        drag.current = { last: e.clientX }
        e.currentTarget.setPointerCapture(e.pointerId)
    }
    const move = (e: ReactPointerEvent) => {
        const d = drag.current
        if (!d) return
        // seen from above, the near side of the ring follows the pointer; inside the wall, the far side does
        push.current = (e.clientX - d.last) * 0.1 * (1 - 2 * morph.current)
        d.last = e.clientX
    }
    const up = () => (drag.current = null)
    // each card appears twice so the ring is full; the copies split into two rows of the wall
    const cards = [...PROBLEMS, ...PROBLEMS]
    const N = cards.length
    const face = (c: [string, string, string], i: number, back = false) => (
        <div className={"r-face" + (back ? " back" : "")}>
            <span className="r-top">
                <span className={"r-level " + c[1].toLowerCase()}>{c[1]}</span>
                <span>{String((i % PROBLEMS.length) + 1).padStart(2, "0")}</span>
            </span>
            <span className="r-title">{c[0]}</span>
            <span className="r-sig">
                <b>def</b> {c[2]}
            </span>
        </div>
    )
    return (
        <section className="s-finale" id="problems" ref={wrap}>
            <div className="r-pin" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                <div className="r-stage">
                    <div className="r-tilt">
                        <div className="r-ring">
                            {cards.map((c, i) => (
                                <div className="r-spoke" key={i} style={{ transform: `rotateY(${(i * 360) / N}deg)` }}>
                                    <div className="r-card" style={{ "--row": i % 2 ? 1 : -1 } as CSSProperties} aria-hidden={i >= PROBLEMS.length}>
                                        {face(c, i)}
                                        {face(c, i, true)}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="r-mid">
                    <span className="r-count">{PROBLEMS.length} problems and follow-ups</span>
                    <h2>
                        The kind of problems you practise on LeetCode. <span className="dim">Written for talking through.</span>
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
        const on = () => {
            const b = el.getBoundingClientRect()
            const vh = window.innerHeight
            const p = (vh * 0.95 - b.top) / (vh * 0.3 + b.height)
            words.forEach((w, i) => {
                const x = Math.min(1, Math.max(0, p * (words.length + 1) - i))
                w.style.opacity = String(0.16 + 0.84 * x)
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
const LOGO = "https://framerusercontent.com/images/UFr3uGghDApSRbn5twlDfd17UAI.png?width=500&height=500"

function StartButton({ start, light = false }: { start: Start; light?: boolean }) {
    return (
        <button type="button" className={"s-pill" + (light ? " light" : "")} onClick={start.start} disabled={start.starting}>
            {start.starting ? "Starting…" : "Start an interview"}
        </button>
    )
}

function Hero({ start }: { start: Start }) {
    const ref = useRef<HTMLElement>(null)
    useEffect(() => {
        const on = () => {
            const el = ref.current!
            const b = el.getBoundingClientRect()
            const p = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - window.innerHeight)))
            el.style.setProperty("--p", p.toFixed(3))
            // the card settles three quarters of the way through and holds
            el.style.setProperty("--pe", Math.min(1, p * 1.35).toFixed(3))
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
        <section className="s-hero" ref={ref} id="top">
            <div className="s-heropin">
                <div className="s-herofog">
                    <Shader mode={0} />
                </div>
                <div className="s-wrap s-herotext">
                    <h1>
                        <span className="w" style={{ animationDelay: "0ms" }}>Interviews are out loud.</span>{" "}
                        <span className="w dim" style={{ animationDelay: "140ms" }}>Your practice isn't.</span>
                    </h1>
                    <p className="s-sub w" style={{ animationDelay: "280ms" }}>
                        Bridge is an AI interviewer that talks with you, watches your code as you write it, and tells
                        you what to work on.
                    </p>
                    <div className="s-cta w" style={{ animationDelay: "380ms" }}>
                        <StartButton start={start} />
                        <span className="s-free">Free. No sign-in.</span>
                    </div>
                </div>
                <div className="s-herocard">
                    <div className="w" style={{ animationDelay: "520ms" }}>
                        <HeroLoop />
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
                    <nav>
                        <a href="#how">How it works</a>
                        <a href="#try">Try one</a>
                        <a href="#problems">Problems</a>
                    </nav>
                    <StartButton start={start} />
                </div>
            </header>

            <main>
                <Hero start={start} />

                <section className="s-wrap s-say">
                    <p>
                        <Scrub text="You can solve it alone at your desk. Then someone asks you to explain it while you type, and it gets harder. That part takes practice too." />
                    </p>
                </section>

                <Twice />

                <section className="s-try" id="try">
                    <Shader mode={3} />
                    <div className="s-wrap">
                        <h2>
                            <Scrub text="Now you try." />
                        </h2>
                        <p className="s-sub rv">A short one you can click through. Say your approach, fix the bug, read what comes back.</p>
                        <div className="s-tryframe rv">
                            <Walkthrough onStart={start.start} />
                        </div>
                    </div>
                </section>

                <div className="s-dark">
                    <Finale />
                    <section className="s-end" id="start">
                        <div className="s-endfog">
                            <Shader mode={2} />
                        </div>
                        <div className="s-wrap s-endin">
                            <h2>
                                <Scrub text="Say it out loud before it counts." />
                            </h2>
                            <StartButton start={start} light />
                            <span className="s-free">Free. No sign-in. 40 minutes.</span>
                        </div>
                        <footer className="s-wrap">
                            <span>Bridge</span>
                            <span>Practice, not proctoring.</span>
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
@keyframes s-up{to{opacity:1;transform:none}}
.rv{opacity:0;transform:translateY(18px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
.rv.in{opacity:1;transform:none}

/* nav: a plain row at the top that gathers into a floating pill once you scroll */
.s-nav{position:fixed;inset:0 0 auto;z-index:20;pointer-events:none}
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
.s-free{font-size:14px;color:rgba(33,32,28,.6)}
.s-shader{position:absolute;inset:0;width:100%;height:100%;z-index:-1;display:block}
.s-shader0{background:linear-gradient(135deg,#8c9da8,#b4c8ca)}
.s-shader1{background:linear-gradient(#e9bdd0,#7d86cf 55%,#131f6b)}
.s-shader2{background:#161614}
.s-shader3{background:linear-gradient(135deg,#c6c2dc,#efe6ea)}

/* hero scene */
.s-hero{height:210vh}
.s-heropin{position:sticky;top:0;height:100vh;overflow:hidden}
.s-herofog{position:absolute;inset:0;isolation:isolate;
  -webkit-mask-image:linear-gradient(to bottom,transparent calc(40% - var(--p,0)*75%),#000 calc(92% - var(--p,0)*75%));
  mask-image:linear-gradient(to bottom,transparent calc(40% - var(--p,0)*75%),#000 calc(92% - var(--p,0)*75%))}
.s-heropin::after{content:"";position:absolute;inset:auto 0 0;height:16vh;z-index:3;pointer-events:none;background:linear-gradient(to bottom,rgba(252,252,250,0),#fcfcfa);opacity:var(--pe,0)}
.s-herotext{position:relative;z-index:1;padding-top:max(108px,17vh);opacity:calc(1 - var(--p,0)*2.8);transform:translateY(calc(var(--p,0)*-110px))}
.s-cta{display:flex!important;align-items:center;gap:16px;margin-top:30px}
.s-herocard{position:absolute;left:50%;top:50%;z-index:2;width:min(1004px,calc(100% - 96px));
  transform:translate(-50%,calc(-50% + 24px + (1 - var(--pe,0))*max(300px,46vh))) scale(calc(.9 + var(--pe,0)*.1));
  filter:drop-shadow(0 30px 60px rgba(40,50,60,calc(.08 + var(--pe,0)*.14)))}
.h-frame{grid-template-columns:1fr!important}
.h-body{display:grid;grid-template-columns:1.2fr 1fr;height:372px}
.h-left{display:flex;flex-direction:column;border-right:1px solid rgba(0,0,0,.07);min-width:0}
.h-left .bw-editor{flex:1}
.h-right{display:flex;flex-direction:column;min-width:0}
.h-voice{display:flex;flex-direction:column;gap:10px;padding:16px;border-bottom:1px solid rgba(0,0,0,.07)}
.h-bars{display:flex;align-items:center;gap:3px;height:34px}
.h-bars i{flex:1;max-width:5px;height:3px;border-radius:2px;background:#d4d6dc;transition:background .3s}
.h-bars.on i{background:#4f46e5;animation:h-bar .9s ease-in-out infinite}
.h-bars.on.you i{background:#21201c}
@keyframes h-bar{0%,100%{height:4px}50%{height:30px}}
.h-lines{flex:1;display:flex;flex-direction:column;gap:14px;padding:16px;overflow:hidden}
.h-lines .bw-line{grid-template-columns:84px 1fr}
.h-lines .bw-said{font-size:14.5px}
.h-report{margin-top:auto;padding:12px 14px;border:1px solid rgba(0,0,0,.08);border-radius:10px;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.06);display:flex;flex-direction:column;gap:5px;animation:bw-in .5s ease both}
.h-report p{margin:0;font-family:"DM Sans",sans-serif;font-size:13.5px;font-weight:500;line-height:1.4;color:#111}

/* the statement */
.s-say{padding-top:22vh;padding-bottom:24vh}
.s-say p{margin:0;max-width:1000px;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:clamp(28px,4.3vw,58px);line-height:1.12;letter-spacing:-.02em}

/* the same 40 minutes, twice: a full screen that opens up as it arrives */
.s-twice{height:460vh}
.s-pin{position:sticky;top:0;height:100vh}
.s-dusk{position:relative;isolation:isolate;overflow:hidden;height:100%;box-sizing:border-box;display:flex;flex-direction:column;
  padding:96px max(48px,calc((100vw - 1116px)/2)) 30px;
  clip-path:inset(calc((1 - var(--e,1))*8vh) calc((1 - var(--e,1))*48px) 0 round calc((1 - var(--e,1))*44px))}
.t-top{display:flex;align-items:baseline;justify-content:space-between;gap:24px}
.t-hint,.t-count{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:rgba(33,32,28,.6)}
.t-hint{margin:8px 0 0}
.t-num{display:block;margin:1vh 0 0 -.04em;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:clamp(84px,25vh,240px);line-height:.95;letter-spacing:-.045em;font-variant-numeric:tabular-nums;color:#21201c}
.t-cards{margin-top:auto;display:grid;grid-template-columns:1fr 1.25fr;gap:16px;align-items:end;container-type:normal!important}
.t-card{border-radius:20px;padding:20px 22px;min-height:168px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}
.t-silent{background:rgba(255,255,255,.16);border:1px dashed rgba(255,255,255,.55)}
.t-silent .bw-label{color:rgba(255,255,255,.8)}
.t-silent p{font-size:19px;line-height:1.35;color:#fff;animation:bw-in .45s ease both}
.t-loud{background:rgba(255,255,255,.82);border:1px solid rgba(255,255,255,.7);box-shadow:0 8px 40px rgba(0,0,0,.12)}
.t-loudhead{display:flex;align-items:center;justify-content:space-between;gap:12px}
.t-skill{font-family:"JetBrains Mono",monospace;font-size:10.5px;letter-spacing:.5px;text-transform:uppercase;color:#4f46e5;border:1px solid rgba(79,70,229,.4);border-radius:999px;padding:3px 9px;animation:bw-in .45s ease both}
.t-lines{display:flex;flex-direction:column;gap:12px}
.t-report{margin:0}
.t-track{position:relative;height:40px;margin-top:24px;border-top:1px solid rgba(255,255,255,.35);
  background:repeating-linear-gradient(to right,rgba(255,255,255,.28) 0 1px,transparent 1px 2.5%) top left/100% 5px no-repeat}
.t-fill{position:absolute;top:-1px;left:0;height:1px;background:#fff}
.t-tick{position:absolute;top:0;padding:14px 0 0;background:none;border:0;font-family:"JetBrains Mono",monospace;font-size:11px;color:rgba(255,255,255,.55);transition:color .3s}
.t-tick::before{content:"";position:absolute;top:-5px;left:0;width:1px;height:12px;background:currentColor}
.t-tick.on,.t-tick:hover{color:#fff}

/* try: a sheet of fog that slides up over the mountains */
.s-try{position:relative;z-index:2;isolation:isolate;overflow:hidden;margin-top:-44px;padding:150px 0 190px;border-radius:44px 44px 0 0}
.s-tryframe{margin-top:48px}
.bw-bare{position:relative}

/* the dark end */
.s-dark{position:relative;z-index:3;margin-top:-44px;border-radius:44px 44px 0 0;background:#161614;color:#fff}
.s-dark .s-sub{color:rgba(255,255,255,.66)}
.s-finale{height:440vh}
.r-pin{position:sticky;top:0;height:100vh;overflow:hidden;isolation:isolate;border-radius:44px 44px 0 0;cursor:grab;user-select:none;touch-action:pan-y}
.r-pin:active{cursor:grabbing}
.r-stage{position:absolute;inset:0;perspective:1000px;opacity:calc(1 - var(--out,0)*.7);filter:blur(calc(var(--out,0)*14px));transform:scale(calc(1 + var(--out,0)*.3))}
.r-tilt{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;
  transform:scale(var(--rs,1)) translateZ(calc(var(--m,0)*700px)) rotateX(calc((1 - var(--m,0))*-50deg))}
.r-ring,.r-spoke,.r-card{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}
.r-ring{transform:rotateY(var(--spin,0deg))}
.r-card{transform:translateX(calc(430px + var(--m,0)*350px)) translateY(calc(var(--row)*var(--m,0)*146px)) rotateY(calc(var(--m,0)*-90deg))}
.r-face{position:absolute;left:-95px;top:-135px;width:190px;height:270px;box-sizing:border-box;padding:14px 14px 13px;border-radius:12px;display:flex;flex-direction:column;color:#fff;
  -webkit-backface-visibility:hidden;backface-visibility:hidden;border:1px solid rgba(255,255,255,.16);filter:blur(var(--b,0px));
  background:radial-gradient(130% 70% at 20% 0%,rgba(196,150,172,.2),transparent 62%),linear-gradient(#2a2a28,#1c1c1a)}
.r-face.back{transform:rotateY(180deg)}
.r-top{display:flex;justify-content:space-between;font-family:"JetBrains Mono",monospace;font-size:9.5px;letter-spacing:1px;text-transform:uppercase;color:rgba(255,255,255,.4)}
.r-level{display:flex;align-items:center;gap:6px;color:rgba(255,255,255,.72)}
.r-level::before{content:"";width:5px;height:5px;border-radius:50%;background:#c496ac}
.r-level.easy::before{background:#7fd6a3}.r-level.medium::before{background:#e6b566}.r-level.hard::before{background:#e8857c}
.r-title{margin-top:26px;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:24px;line-height:1.06;letter-spacing:-.4px}
.r-sig{margin-top:auto;padding-top:11px;border-top:1px solid rgba(255,255,255,.1);font-family:"JetBrains Mono",monospace;font-size:10px;line-height:1.45;color:rgba(255,255,255,.5);overflow-wrap:anywhere}
.r-sig b{font-weight:400;color:#c9a0b4}
.r-mid{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(calc(.9 + var(--txt,1)*.1));opacity:var(--txt,1);width:min(430px,calc(100% - 48px));display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;pointer-events:none}
.r-mid h2{font-size:clamp(24px,2.6vw,34px)}
.r-mid h2 .dim{color:rgba(255,255,255,.5)}
.r-count{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:rgba(255,255,255,.6)}
.s-end{position:relative;z-index:1;isolation:isolate;margin-top:-34vh;min-height:118vh;display:flex;flex-direction:column;justify-content:flex-end}
.s-endfog{position:absolute;inset:0;z-index:-1;isolation:isolate;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 38%);mask-image:linear-gradient(to bottom,transparent 0,#000 38%)}
.s-endin{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:26px;padding-top:44vh;padding-bottom:16vh}
.s-end h2{font-size:clamp(38px,6.6vw,88px);letter-spacing:-.03em;line-height:1.02;max-width:900px}
.s-end .s-free{color:rgba(255,255,255,.6);margin-top:-10px}
.lp footer{width:100%;display:flex;justify-content:space-between;padding-top:28px;padding-bottom:36px;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.42px;text-transform:uppercase;color:rgba(255,255,255,.5)}

@media(max-width:1400px){.r-tilt{--rs:.82}}
@media(max-width:860px){
  .s-wrap{padding:0 16px}
  .s-nav nav{display:none}
  .s-nav.scrolled .s-navin{max-width:calc(100% - 24px)}
  .s-sub{font-size:17px}
  .s-hero{height:auto}
  .s-heropin::after{display:none}
  .s-heropin{position:static;height:auto;overflow:visible;padding-bottom:36px}
  .s-herofog{-webkit-mask-image:linear-gradient(to bottom,transparent 30%,#000 70%);mask-image:linear-gradient(to bottom,transparent 30%,#000 70%)}
  .s-herotext{padding-top:104px;opacity:1;transform:none}
  .s-herocard{position:relative;left:auto;top:auto;width:auto;margin:36px 12px 0;transform:none}
  .h-body{grid-template-columns:1fr;height:auto}
  .h-left{border-right:0;border-bottom:1px solid rgba(0,0,0,.07)}
  .h-lines{min-height:230px}
  .s-say{padding-top:90px;padding-bottom:110px}
  .s-dusk{padding:84px 16px 20px}
  .t-top{flex-direction:column;gap:0}
  .t-count{display:none}
  .t-num{font-size:min(25vh,27vw)}
  .t-cards{grid-template-columns:1fr;gap:10px}
  .t-card{min-height:0;padding:14px 16px}
  .t-silent p{font-size:16px}
  .t-tick{font-size:9.5px}
  .s-try{padding:90px 0 120px;border-radius:28px 28px 0 0;margin-top:-28px}
  .s-dark{border-radius:28px 28px 0 0;margin-top:-28px}
  .r-pin{border-radius:28px 28px 0 0}
  .r-tilt{--rs:.46}
  .r-mid{width:min(230px,calc(100% - 48px))}
  .r-mid h2{font-size:20px}
}
@media(prefers-reduced-motion:reduce){.w,.rv{opacity:1;transform:none;animation:none;transition:none}html{scroll-behavior:auto}}
`
