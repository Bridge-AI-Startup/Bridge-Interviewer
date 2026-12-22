// The landing page at "/". Live shader backdrops, a hero that plays by itself,
// a section the scroll drives, the clickable walkthrough, and a shelf of real
// problems. Every Start button opens a real coding interview.
import { useEffect, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";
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
            const b = wrap.current!.getBoundingClientRect()
            const total = b.height - window.innerHeight
            const x = Math.min(1, Math.max(0, -b.top / total))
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
                <div className="s-wrap s-twicehead">
                    <h2>The same 40 minutes, twice.</h2>
                    <p className="s-sub">Scroll to move the clock.</p>
                </div>
                <div className="s-wrap s-pinfill">
                    <div className="s-panel s-dusk">
                        <Shader mode={1} scroll={prog} />
                        <div className="t-clock">
                            <span className="t-min">Minute</span>
                            <span className="t-num">{mmss(secs)}</span>
                        </div>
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
            </div>
        </section>
    )
}

/* ------------------------------------------------------------------ */
/* A shelf of real problems you can drag                               */
/* ------------------------------------------------------------------ */

const PROBLEMS: [string, string][] = [
    ["Pair Sum", "Easy"],
    ["Balanced Brackets", "Easy"],
    ["Longest Run", "Easy"],
    ["Largest Number", "Easy"],
    ["Anagram Groups", "Medium"],
    ["Merge Bookings", "Medium"],
    ["Longest Unique Stretch", "Medium"],
    ["Everyone Else's Product", "Medium"],
]

function Shelf() {
    const ref = useRef<HTMLDivElement>(null)
    const drag = useRef<{ x: number; left: number; v: number; last: number } | null>(null)
    const [grabbing, setGrabbing] = useState(false)
    const down = (e: ReactPointerEvent) => {
        if (e.pointerType !== "mouse") return // touch scrolls by itself
        drag.current = { x: e.clientX, left: ref.current!.scrollLeft, v: 0, last: e.clientX }
        setGrabbing(true)
        ref.current!.setPointerCapture(e.pointerId)
    }
    const move = (e: ReactPointerEvent) => {
        const d = drag.current
        if (!d) return
        d.v = e.clientX - d.last
        d.last = e.clientX
        ref.current!.scrollLeft = d.left - (e.clientX - d.x)
    }
    const up = () => {
        const d = drag.current
        drag.current = null
        setGrabbing(false)
        if (!d) return
        // let it coast
        let v = Math.max(-40, Math.min(40, d.v))
        const coast = () => {
            if (Math.abs(v) < 0.4 || drag.current || !ref.current) return
            ref.current.scrollLeft -= v
            v *= 0.94
            requestAnimationFrame(coast)
        }
        coast()
    }
    return (
        <div
            className={"p-shelf" + (grabbing ? " grabbing" : "")}
            ref={ref}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
        >
            {PROBLEMS.map(([title, level], i) => (
                <div className="p-card" key={title}>
                    <span className="p-no">{String(i + 1).padStart(2, "0")}</span>
                    <span className="p-title">{title}</span>
                    <span className="p-meta">
                        <span className={"p-level " + level.toLowerCase()}>{level}</span>
                        <span>40 min</span>
                        <span>Python or JavaScript</span>
                    </span>
                </div>
            ))}
            {["Behavioral", "System design"].map((title) => (
                <div className="p-card later" key={title}>
                    <span className="p-no">Later</span>
                    <span className="p-title">{title}</span>
                    <span className="p-meta">
                        <span>Not built yet</span>
                    </span>
                </div>
            ))}
        </div>
    )
}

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

export function LandingPage() {
    const [scrolled, setScrolled] = useState(false)
    useSmoothScroll()
    const start = useStart()
    useEffect(() => {
        const on = () => setScrolled(window.scrollY > 8)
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

            <main id="top">
                <section className="s-wrap s-hero">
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
                    <div className="s-panel s-heropanel w" style={{ animationDelay: "480ms" }}>
                        <Shader mode={0} />
                        <HeroLoop />
                    </div>
                </section>

                <Twice />

                <section className="s-wrap s-sec" id="try">
                    <h2 className="rv">Now you try.</h2>
                    <p className="s-sub rv">A short one you can click through. Say your approach, fix the bug, read what comes back.</p>
                    <div className="s-panel s-trypanel rv">
                        <Shader mode={3} />
                        <Walkthrough onStart={start.start} />
                    </div>
                </section>

                <section className="s-sec" id="problems">
                    <div className="s-wrap">
                        <h2 className="rv">Problems written for this.</h2>
                        <p className="s-sub rv">Original problems, not copied from anywhere. Drag to look around.</p>
                    </div>
                    <Shelf />
                </section>

                <section className="s-wrap s-sec" id="start">
                    <div className="s-panel s-end rv">
                        <Shader mode={2} />
                        <h2>Say it out loud before it counts.</h2>
                        <StartButton start={start} light />
                        <span className="s-free">Free. No sign-in. 40 minutes.</span>
                    </div>
                    <footer>
                        <span>Bridge</span>
                        <span>Practice, not proctoring.</span>
                    </footer>
                </section>
            </main>
        </div>
    )
}

const CSS = `
@media(pointer:coarse){html{scroll-behavior:smooth}}
.lp{min-height:100vh;background:#fcfcfa;color:#21201c;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:clip}
.lp a{color:inherit;text-decoration:none}
.lp button{cursor:pointer}
.s-wrap{max-width:1212px;margin:0 auto;padding:0 48px;box-sizing:border-box}
.lp h1,.lp h2{font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;margin:0}
.lp h1{font-size:clamp(34px,4.6vw,52px);line-height:1.08;letter-spacing:-.52px;max-width:980px}
.lp h1 .dim{color:rgba(33,32,28,.63)}
.lp h2{font-size:clamp(28px,3.3vw,38px);line-height:1.15;letter-spacing:-.2px}
.s-sub{font-size:20px;line-height:1.4;color:rgba(33,32,28,.9);margin:12px 0 0;max-width:760px}

.w{display:inline-block;opacity:0;transform:translateY(14px);animation:s-up .8s cubic-bezier(.2,.7,.2,1) forwards}
.lp p.w,.lp div.w{display:block}
@keyframes s-up{to{opacity:1;transform:none}}
.rv{opacity:0;transform:translateY(18px);transition:opacity .8s cubic-bezier(.2,.7,.2,1),transform .8s cubic-bezier(.2,.7,.2,1)}
.rv.in{opacity:1;transform:none}

/* nav */
.s-nav{position:fixed;inset:0 0 auto;z-index:20;transition:background .3s,box-shadow .3s}
.s-nav.scrolled{background:rgba(252,252,250,.82);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 1px 0 rgba(0,0,0,.06)}
.s-navin{display:flex;align-items:center;height:68px;gap:36px}
.s-logo{display:flex;align-items:center;gap:8px;font-size:18px;margin-right:auto}
.s-logo img{display:block;width:36px;height:36px;object-fit:cover}
.s-nav nav{display:flex;gap:28px}
.s-nav nav a{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12.5px;letter-spacing:.42px;text-transform:uppercase;color:rgba(33,32,28,.7);transition:color .2s}
.s-nav nav a:hover{color:#21201c}
.s-pill{display:inline-flex;align-items:center;height:34px;padding:0 13px;border:0;border-radius:999px;background:#21201c;color:#fff;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:14px;letter-spacing:.42px;text-transform:uppercase;white-space:nowrap;transition:transform .2s,background .2s}
.s-pill:hover{background:#000;transform:translateY(-1px)}
.s-pill.light{background:#fff;color:#21201c}
.s-pill.light:hover{background:#f1f1ee}
.s-pill:disabled{opacity:.6;cursor:default;transform:none}
.s-error{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:30;padding:10px 16px;border-radius:12px;background:#21201c;color:#fff;font-size:14px;box-shadow:0 8px 30px rgba(0,0,0,.2)}

/* hero */
.s-hero{padding-top:148px}
.s-cta{display:flex!important;align-items:center;gap:16px;margin-top:30px}
.s-free{font-size:14px;color:rgba(33,32,28,.6)}
.s-panel{position:relative;border-radius:32px;overflow:hidden;isolation:isolate}
.s-shader{position:absolute;inset:0;width:100%;height:100%;z-index:-1;display:block}
.s-shader0{background:linear-gradient(135deg,#8c9da8,#b4c8ca)}
.s-shader1{background:linear-gradient(#e9bdd0,#7d86cf 55%,#131f6b)}
.s-shader2{background:#161816}
.s-shader3{background:linear-gradient(135deg,#c6c2dc,#efe6ea)}
.s-heropanel{margin-top:52px;padding:56px}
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

/* twice */
.s-twice{height:440vh;margin-top:120px}
.s-pin{position:sticky;top:0;height:100vh;display:flex;flex-direction:column;padding:84px 0 24px;box-sizing:border-box}
.s-twicehead{width:100%;display:flex;align-items:baseline;justify-content:space-between;gap:24px;padding-bottom:22px}
.s-twicehead .s-sub{margin:0;font-size:16px;color:rgba(33,32,28,.6)}
.s-pinfill{flex:1;width:100%;min-height:0;display:flex}
.s-dusk{flex:1;display:flex;flex-direction:column;padding:36px 40px 30px}
.t-clock{display:flex;flex-direction:column;gap:2px}
.t-min{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:rgba(33,32,28,.65)}
.t-num{font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:clamp(64px,11vh,128px);line-height:1;letter-spacing:-2px;font-variant-numeric:tabular-nums;color:#21201c}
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
.t-track{position:relative;height:34px;margin-top:22px;border-top:1px solid rgba(255,255,255,.35)}
.t-fill{position:absolute;top:-1px;left:0;height:1px;background:#fff}
.t-tick{position:absolute;top:0;padding:10px 0 0;background:none;border:0;cursor:pointer;font-family:"JetBrains Mono",monospace;font-size:11px;color:rgba(255,255,255,.55);transition:color .3s}
.t-tick::before{content:"";position:absolute;top:-4px;left:0;width:1px;height:7px;background:currentColor}
.t-tick.on,.t-tick:hover{color:#fff}

/* sections */
.s-sec{padding-top:140px}
.s-trypanel{margin-top:44px;padding:56px}
.bw-bare{position:relative}

/* shelf */
.p-shelf{display:flex;gap:16px;margin-top:44px;padding:8px max(48px,calc((100vw - 1116px)/2)) 28px;overflow-x:auto;scrollbar-width:none;cursor:grab;user-select:none}
.p-shelf::-webkit-scrollbar{display:none}
.p-shelf.grabbing{cursor:grabbing}
.p-card{flex:none;width:286px;height:290px;box-sizing:border-box;padding:22px;border-radius:24px;background:#fff;border:1px solid rgba(0,0,0,.07);display:flex;flex-direction:column;transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s}
.p-card:hover{transform:translateY(-6px) rotate(-.6deg);box-shadow:0 18px 40px rgba(0,0,0,.08)}
.p-card:nth-child(even):hover{transform:translateY(-6px) rotate(.6deg)}
.p-no{font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.5px;text-transform:uppercase;color:#9ca3af}
.p-title{font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:30px;line-height:1.1;letter-spacing:-.4px;margin-top:auto}
.p-meta{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:16px;padding-top:14px;border-top:1px solid rgba(0,0,0,.07);font-family:"DM Sans",sans-serif;font-size:12px;color:#6b7280}
.p-level{font-family:"JetBrains Mono",monospace;font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;font-weight:700}
.p-level.easy{color:#15803d}.p-level.medium{color:#b45309}
.p-card.later{background:transparent;border-style:dashed;border-color:rgba(0,0,0,.18)}
.p-card.later .p-title{color:rgba(33,32,28,.45)}

/* end */
.s-end{padding:120px 56px;display:flex;flex-direction:column;align-items:flex-start;gap:26px}
.s-end h2{color:#fff;font-size:clamp(34px,4.6vw,52px);letter-spacing:-.52px;max-width:700px}
.s-end .s-free{color:rgba(255,255,255,.6);margin-top:-10px}
.lp footer{display:flex;justify-content:space-between;padding:36px 0 48px;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.42px;text-transform:uppercase;color:rgba(33,32,28,.55)}

@media(max-width:860px){
  .s-wrap{padding:0 16px}
  .s-nav nav{display:none}
  .s-hero{padding-top:104px}
  .s-sub{font-size:17px}
  .s-panel{border-radius:24px}
  .s-heropanel,.s-trypanel{padding:14px}
  .h-body{grid-template-columns:1fr;height:auto}
  .h-left{border-right:0;border-bottom:1px solid rgba(0,0,0,.07)}
  .h-lines{min-height:230px}
  .s-twice{margin-top:80px}
  .s-twicehead{flex-direction:column;gap:4px;padding-bottom:14px}
  .s-dusk{padding:22px 18px 20px}
  .t-cards{grid-template-columns:1fr;gap:10px}
  .t-card{min-height:0;padding:14px 16px}
  .t-silent p{font-size:16px}
  .t-tick{font-size:9.5px}
  .s-sec{padding-top:88px}
  .p-shelf{padding-left:16px;padding-right:16px}
  .p-card{width:232px;height:270px}
  .p-title{font-size:25px}
  .s-end{padding:72px 24px}
}
@media(prefers-reduced-motion:reduce){.w,.rv{opacity:1;transform:none;animation:none;transition:none}html{scroll-behavior:auto}}
`
