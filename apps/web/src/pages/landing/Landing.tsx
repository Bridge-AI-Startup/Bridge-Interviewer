import { MemoryPreview, ReportNote } from "./MemoryPreview"
import { VoiceRidge } from "./VoiceRidge"
import { Roadmap } from "./Roadmap"
// The landing page at "/". Live shader backdrops, a scroll-driven hero,
// a section the scroll drives, the clickable walkthrough, and a shelf of real
// problems. Every Start button opens a real coding interview.
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { CODE, hl, reduced } from "./code";
import { useStart, type Start } from "./useStart";
import "./hero-visual.css";
import { useAccent } from "./accent";

// Try-out: with the lime accent the launch video stands where the scroll demo was.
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
                        <span className="bw-name">Merge Bookings</span>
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
                                <p className="ice-question">{H_Q}</p>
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
/* The same 40 minutes, twice. The page scroll is the clock.           */
/* ------------------------------------------------------------------ */

// One exchange from an interview on Merge Bookings, read by scrolling. This one is written
// by us as an example; swap in a real session's words when there is one.
// who, which clip in /landing (exchange-N.mp3) and how long it is, words, and how much of the code exists once the turn is over.
const TURNS: { who: "Interviewer" | "You"; clip: number; secs: number; say: string; lines: number }[] = [
    { who: "Interviewer", clip: 9, secs: 8.12, say: "Look at line 7. I'll draw it on the whiteboard. One booking ends at 3, and the next one starts at 3. What happens?", lines: 11 },
    { who: "You", clip: 10, secs: 4.21, say: "I guess they'd stay separate, right? They don't actually overlap.", lines: 11 },
    { who: "Interviewer", clip: 11, secs: 3.0, say: "Right, but is there any gap between them?", lines: 11 },
    { who: "You", clip: 6, secs: 4.99, say: "They touch, so they should merge. That needs to be less than or equal.", lines: 11 },
]
// The interviewer points at the bug in the first turn. The candidate gets it wrong, is asked
// a question that doesn't give the answer away, and fixes it in the last turn.
const CATCH = 0, FIX = 3
const mmss = (s: number) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0")
// The scene's timeline is the exchange as you hear it: each turn takes its clip's length
// at the speed it is played, then a short breath. Scrolling covers the same timeline.
const RATE = 1.25, GAP = 0.33, SAID = 0.85
const SPANS = TURNS.map((t) => t.secs / RATE + GAP)
const TOTAL = SPANS.reduce((a, b) => a + b, 0)
const STARTS = SPANS.map((_, i) => SPANS.slice(0, i).reduce((a, b) => a + b, 0))
/** How far through the scene (0 to 1) a point in a turn is: 2.5 is halfway through the third turn. */
const fracFor = (at: number) => {
    const i = Math.min(TURNS.length - 1, Math.max(0, Math.floor(at)))
    return (STARTS[i]! + Math.min(1, at - i) * SPANS[i]!) / TOTAL
}
/** The turn at a point in the scene, and how far through it. */
const locate = (v: number): [number, number] => {
    const t = Math.min(0.99999, Math.max(0, v)) * TOTAL
    let i = TURNS.length - 1
    while (i > 0 && STARTS[i]! > t) i--
    return [i, (t - STARTS[i]!) / SPANS[i]!]
}

function Exchange({ listenButton }: { listenButton: MutableRefObject<HTMLButtonElement | null> }) {
    const wrap = useRef<HTMLDivElement>(null)
    const prog = useRef(0)
    const [v, setV] = useState(0)
    // two layouts to compare: the turns running down the screen, or one turn at a time
    // Listen: plays the turns one after another and moves the page in time with each voice.
    // Scrolling doesn't stop it: the voice jumps to whatever the scroll lands on and carries on.
    // The clips are generated voices reading the example, not a recording of a real interview.
    const [playing, setPlaying] = useState(false)
    const stop = useRef<() => void>(() => {})
    // While Listen plays and the scene isn't pinned yet, the voice sets the position and scroll doesn't.
    const live = useRef(false)
    const show = useRef<(x: number) => void>(() => {})
    useEffect(() => () => stop.current(), [])
    const listen = () => {
        if (playing) return stop.current()
        const el = wrap.current!
        const n = TURNS.length
        const audio = new Audio()
        let raf = 0, timer = 0, i = 0, over = false, restFrom = 0
        // loaded: the turn whose clip is in the player. drove: where Listen last put the page.
        // scrub: when the reader last moved the page themselves (0 while the voice leads).
        let loaded = -1, drove: number | null = null, scrub = 0, seenY = 0
        const yFor = (at: number) => el.getBoundingClientRect().top + window.scrollY + fracFor(at) * (el.offsetHeight - window.innerHeight)
        const end = () => {
            if (over) return
            over = true
            audio.pause()
            cancelAnimationFrame(raf)
            clearTimeout(timer)
            window.removeEventListener("keydown", key)
            live.current = false
            setPlaying(false)
        }
        const key = (e: KeyboardEvent) => {
            if (e.key === "Escape") end()
        }
        // Play turn k from a point in its clip (0 is the start, 1 the end).
        const turn = (k: number, from = 0) => {
            if (over) return
            if (k >= n) return end()
            i = k
            restFrom = 0
            clearTimeout(timer)
            const go = () => {
                if (over || i !== k) return
                audio.currentTime = audio.duration > 0 ? from * audio.duration : 0
                // a little quicker than the voices were generated; the pitch is kept
                audio.playbackRate = RATE
                // a pause while the reader scrolls cancels a play that hasn't started: not a failure
                audio.play().catch((e: unknown) => {
                    if ((e as { name?: string } | null)?.name !== "AbortError") end()
                })
            }
            if (loaded === k && audio.readyState >= 1) return go()
            loaded = k
            audio.onloadedmetadata = go
            audio.src = `/landing/exchange-${TURNS[k]!.clip}.mp3`
        }
        // The reader has stopped moving the page: carry on from what is on screen.
        const resume = () => {
            scrub = 0
            drove = null
            const b = el.getBoundingClientRect()
            // scrolled well away from the scene, above it or past its end
            if (b.top > window.innerHeight * 0.6 || b.bottom < window.innerHeight - 1 || prog.current > 0.985) return end()
            const [k, within] = locate(prog.current)
            if (within >= SAID) turn(k + 1)
            else turn(k, within / SAID)
        }
        const follow = () => {
            if (over) return
            const now = performance.now()
            const y = window.scrollY
            // The page moved and Listen didn't move it: the reader is scrolling. Stop leading,
            // let the scroll set what is on screen, and pick the voice up from there once it rests.
            const handOver = () => {
                scrub = now
                seenY = y
                audio.pause()
                clearTimeout(timer)
                restFrom = 0
                live.current = false
            }
            if (!scrub && drove !== null && Math.abs(y - drove) > 2) handOver()
            if (scrub) {
                if (Math.abs(y - seenY) > 0.5) {
                    seenY = y
                    scrub = now
                } else if (now - scrub > 220) resume()
                raf = requestAnimationFrame(follow)
                return
            }
            // through the clip, then across the breath after it, so the page never jumps
            const d = audio.duration
            const at = restFrom
                ? i + SAID + (1 - SAID) * Math.min(1, (now - restFrom) / (GAP * 1000))
                : i + (d > 0 ? SAID * Math.min(1, audio.currentTime / d) : 0)
            // Pinned and filling the screen: move the page, which nobody sees move, so scrolling
            // carries on from the same place afterwards. Still opening up: leave the page where
            // it is and move only the words and the code.
            const box = el.getBoundingClientRect()
            const wasLive = live.current
            live.current = box.top > 1
            if (live.current) {
                // scrolled back up until the scene is off the screen
                if (box.top > window.innerHeight) return end()
                drove = null
                show.current(fracFor(at))
            } else if (wasLive && -box.top / (box.height - window.innerHeight) > 0.03) {
                // arrived in the pinned scene somewhere other than its start: the reader's scroll leads
                handOver()
            } else {
                window.scrollTo(0, yFor(at))
                drove = window.scrollY
            }
            raf = requestAnimationFrame(follow)
        }
        audio.onended = () => {
            restFrom = performance.now()
            timer = window.setTimeout(() => turn(i + 1), GAP * 1000)
        }
        audio.onerror = end
        window.addEventListener("keydown", key)
        stop.current = end
        setPlaying(true)
        // start from the turn on screen, or from the top if the exchange has finished
        turn(prog.current > 0.97 ? 0 : locate(prog.current)[0])
        raf = requestAnimationFrame(follow)
    }
    useEffect(() => {
        let open = ""
        const on = () => {
            const el = wrap.current!
            const b = el.getBoundingClientRect()
            const total = b.height - window.innerHeight
            const x = Math.min(1, Math.max(0, -b.top / total))
            // 0 while the section is still below the screen, 1 once it fills it
            const e = Math.min(1, Math.max(0, 1 - b.top / window.innerHeight)).toFixed(3)
            if (e !== open) {
                open = e
                el.querySelector<HTMLElement>(".s-dusk")!.style.setProperty("--e", e)
            }
            if (!live.current) show.current(x)
        }
        show.current = (x: number) => {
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
    const [idx, within] = locate(v)
    const turn = TURNS[idx]!
    const before = idx > 0 ? TURNS[idx - 1]! : null
    const words = turn.say.split(" ")
    // the words arrive while the clip plays, then the turn rests for a breath
    const said = Math.min(1, within / SAID)
    const lit = Math.ceil(said * words.length)
    const speaking = said < 1 && v > 0
    const from = before ? before.lines : turn.lines
    const shown = Math.round(from + (turn.lines - from) * said)
    // the line lights up and the board is drawn as the interviewer says so
    const hot = idx > CATCH || said > 0.25
    const fixed = idx > FIX || (idx === FIX && said > 0.7)
    const jump = (i: number) => {
        const el = wrap.current!
        const top = el.getBoundingClientRect().top + window.scrollY
        smoothTo(top + fracFor(i + 0.9) * (el.offsetHeight - window.innerHeight))
    }
    return (
        <section className="s-twice" ref={wrap} id="how">
            <div className="s-pin">
                <div className="s-dusk">
                    <Shader mode={1} scroll={prog} />
                    <div className="x-top">
                        <span>Merge Bookings · Medium · Python</span>
                        <span>Example exchange</span>
                        <button ref={listenButton} type="button" className={"x-switch x-listen" + (playing ? " on" : "")} onClick={listen}>
                            {playing ? "Pause" : "Listen to demo"}
                        </button>
                        <span className="x-clock">
                            {mmss(v * TOTAL)} / {mmss(TOTAL)}
                        </span>
                    </div>
                    <div className="x-body">
                            <div className="x-talk">
                                <p className="x-before" key={"b" + idx}>
                                    {before ? before.say : ""}
                                </p>
                                <div className={"x-who" + (turn.who === "You" ? " you" : "")}>
                                    <span className={"x-bars" + (speaking ? " on" : "")} aria-hidden="true">
                                        {Array.from({ length: 5 }, (_, i) => (
                                            <i key={i} style={{ animationDelay: i * 110 + "ms" }} />
                                        ))}
                                    </span>
                                    {turn.who}
                                </div>
                                <p className="x-say">
                                    {words.map((w, i) => (
                                        <span key={idx + "-" + i} className={i < lit ? "on" : ""}>
                                            {w}{" "}
                                        </span>
                                    ))}
                                </p>
                            </div>
                        <div className="x-right">
                        <div className="x-code bw-root">
                            <div className="bw-editor" aria-hidden="true">
                                {CODE.map((l, i) => (
                                    <div key={i} className={"bw-ln" + (i < shown ? " in" : "") + (i === 6 && hot ? (fixed ? " ok" : " hot") : "")}>
                                        <span className="bw-no">{i + 1}</span>
                                        <span className="bw-src">{i === 6 && fixed ? hl(l.replace("<", "<=")) : hl(l)}</span>
                                    </div>
                                ))}
                            </div>
                            {/* the one thing a chat assistant can't do: it is looking at the same editor you are */}
                            <p className={"x-sees" + (hot ? " on" : "")}>
                                <i aria-hidden="true" />
                                It reads your code as you type. <span>You never paste anything.</span>
                            </p>
                        </div>
                        {/* The room's board: the interviewer puts its example there as it asks about it.
                            It is drawn when the question comes, and the two bookings join once the fix is in. */}
                        <div className={"x-board" + (hot ? " on" : "") + (fixed ? " ok" : "")}>
                            <div className="x-brow" aria-hidden="true">
                                <code>[1, 3] [3, 5]</code>
                                <div className="x-bline">
                                    <i className="a" />
                                    <i className="b" />
                                    <b style={{ left: 0 }}>1</b>
                                    <b className="mid" style={{ left: "50%" }}>3</b>
                                    <b style={{ left: "100%" }}>5</b>
                                </div>
                                <code className="x-bout">{fixed ? "→ [1, 5]" : "→ ?"}</code>
                            </div>
                            <p className="x-sees on">
                                <i aria-hidden="true" />
                                It draws the example on a whiteboard as it asks.
                            </p>
                        </div>
                        </div>
                    </div>
                    <div className="t-track">
                        <div className="t-fill" style={{ width: v * 100 + "%" }} />
                        {TURNS.map((t, i) => (
                            <button
                                key={i}
                                type="button"
                                className={"t-tick" + (i === idx ? " on" : "")}
                                style={{ left: (STARTS[i]! / TOTAL) * 100 + "%" }}
                                onClick={() => jump(i)}
                                aria-label={t.who + ": " + t.say}
                            >
                                {mmss(STARTS[i]!)}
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

// Titles, function names, wording and examples are the real ones in apps/server/src/problems:
// the line is the problem's own sentence (a follow-up's "what's new" line), cut short, and the
// example is one of its own, with the answer its reference solution gives.
// title, level, function, the id of the problem a click starts (a follow-up starts its parent),
// the line, the example's arguments, its answer
const PROBLEMS: [string, string, string, string, string, string, string][] = [
    ["Pair Sum", "Easy", "pair_sum", "pair-sum", "Find the two different positions whose values add up to target.", "[3, 9, 14, 4], 13", "[1, 3]"],
    ["Count the Pairs", "Follow-up", "count_pairs", "pair-sum", "There can now be many pairs, or none. Count them all.", "[3, 3, 3], 6", "3"],
    ["Merge Bookings", "Medium", "merge_intervals", "merge-bookings", "Merge every set of bookings that overlap or touch, sorted by start time.", "[[8, 10], [1, 3], [2, 6]]", "[[1, 6], [8, 10]]"],
    ["Rooms Needed", "Follow-up", "rooms_needed", "merge-bookings", "The bookings can no longer share one room. How many rooms are needed?", "[[1, 4], [2, 5], [7, 9]]", "2"],
    ["Rainwater Wall", "Hard", "trapped_water", "rainwater-wall", "After heavy rain, water settles in the dips between columns. Return the total held.", "[3, 0, 2, 0, 4]", "7"],
    ["Balanced Brackets", "Easy", "is_balanced", "balanced-brackets", "Is every opening bracket closed by the same kind of bracket, in the right order?", "'([]{})'", "True"],
    ["Where It Breaks", "Follow-up", "first_unbalanced", "balanced-brackets", "Instead of true or false, return the position of the bracket that breaks the balance.", "'(]'", "1"],
    ["Anagram Groups", "Medium", "group_anagrams", "anagram-groups", "Put words that are anagrams of each other into the same group.", "['rat', 'tar', 'art', 'star', 'tsar', 'cat']", "[['rat', 'tar', 'art'], ['star', 'tsar'], ['cat']]"],
    ["Anagrams Inside a Text", "Follow-up", "find_anagrams", "anagram-groups", "Find every place an anagram of one word appears inside a longer text.", "'tarxrat', 'rat'", "[0, 4]"],
    ["Longest Run", "Easy", "longest_run", "longest-run", "Return the length of the longest stretch of positions that all hold the same value.", "[4, 4, 1, 1, 1, 4]", "3"],
    ["Every Run", "Follow-up", "run_lengths", "longest-run", "Return every run, in order, not only the length of the longest.", "[4, 4, 4, 1, 1, 4]", "[[4, 3], [1, 2], [4, 1]]"],
    ["Shortest Covering Window", "Hard", "shortest_window", "shortest-covering-window", "Return the shortest part of s that contains every character of t, including repeats.", "'xaybzcab', 'abc'", "'cab'"],
    ["Count the Covering Windows", "Follow-up", "count_covering_windows", "shortest-covering-window", "Count every part of s that covers t, not just the shortest.", "'abca', 'ab'", "4"],
    ["Longest Unique Stretch", "Medium", "longest_unique", "longest-unique-stretch", "Return the length of the longest part of s in which no character appears twice.", "'abcabd'", "4"],
    ["At Most K Different", "Follow-up", "longest_k_distinct", "longest-unique-stretch", "Repeats are now allowed, but the stretch may use at most k different characters.", "'aabcbbc', 2", "5"],
    ["Largest Number", "Easy", "largest_number", "largest-number", "Return the largest value in the list.", "[3, 9, 14, 4]", "14"],
    ["Second Largest", "Follow-up", "second_largest", "largest-number", "Return the second largest distinct value instead of the largest.", "[7, 7, 4]", "4"],
    ["Top K", "Follow-up", "largest_k", "largest-number", "Return the k largest values, not just one or two.", "[3, 9, 14, 4], 2", "[14, 9]"],
    ["Everyone Else's Product", "Medium", "products_except_self", "everyone-elses-product", "Each position gets the product of every other value. No division.", "[2, 3, 4]", "[12, 8, 6]"],
    ["Skip the Neighbours Too", "Follow-up", "products_except_neighbours", "everyone-elses-product", "Each position now also leaves out the values next to it.", "[2, 3, 4, 5, 6]", "[120, 30, 12, 6, 24]"],
    ["Window Peaks", "Hard", "window_maximums", "window-peaks", "Slide a window of k values along the list. Return the largest value at each step.", "[1, 4, 2, 0, 5, 3], 3", "[4, 4, 5, 5]"],
    ["Window Spread", "Follow-up", "window_spreads", "window-peaks", "For each window, return the gap between its largest and smallest value.", "[4, 2, 12, 3, 8], 3", "[10, 10, 9]"],
    ["Largest Pool", "Follow-up", "largest_pool", "rainwater-wall", "Return the water in the single largest pool, not the total.", "[3, 0, 3, 1, 1, 4]", "4"],
]
// the problem a follow-up comes after
const PARENT = new Map(PROBLEMS.filter((p) => p[1] !== "Follow-up").map((p) => [p[3], p[0]]))

// The finale, pinned for a few screens. Cards stand in a ring around the heading. Scrolling
// drops you into the ring: the cards turn to face you and open into a curved wall, then
// the wall gives way to the closing line.
// The LeetCode problem each of ours is closest to, by number. Matched by the AI from our function
// names (merge_intervals is 56, trapped_water is 42, and so on), not from an agreed list: check
// them. Ours are reworded originals, so a tag means "this is that problem", not "copied from".
// Company tags ("asked at ...") are not here: nobody has supplied which company asked what.
const LC: Record<string, number> = {
    "Pair Sum": 1,
    "Merge Bookings": 56,
    "Rooms Needed": 253,
    "Rainwater Wall": 42,
    "Balanced Brackets": 20,
    "Anagram Groups": 49,
    "Anagrams Inside a Text": 438,
    "Shortest Covering Window": 76,
    "Longest Unique Stretch": 3,
    "At Most K Different": 340,
    "Everyone Else's Product": 238,
    "Window Peaks": 239,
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
const L3 = lay(3), L4 = lay(4), L5 = lay(5)
const ART: Record<string, ReactNode> = {
    // pair_sum([3, 9, 14, 4], 13): 9 and 4
    "Pair Sum": svg(
        <>
            {cells([3, 9, 14, 4], 50, [1, 3])}
            {arc(L4.c(1), L4.c(3), 46, 26)}
            {note((L4.c(1) + L4.c(3)) / 2, 18, 13)}
        </>,
    ),
    // count_pairs([3, 3, 3], 6): three pairs
    "Count the Pairs": svg(
        <>
            {cells([3, 3, 3], 56)}
            {arc(L3.c(0), L3.c(1), 52, 20)}
            {arc(L3.c(1), L3.c(2), 52, 20)}
            {arc(L3.c(0) - 5, L3.c(2) + 5, 52, 56)}
        </>,
    ),
    // merge_intervals([[8, 10], [1, 3], [2, 6]]) is [[1, 6], [8, 10]]
    "Merge Bookings": svg(
        <>
            <g fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.2">
                <rect x="115" y="8" width="27" height="12" rx="4" />
                <rect x="20" y="26" width="27" height="12" rx="4" />
                <rect x="33" y="44" width="55" height="12" rx="4" />
            </g>
            <path d="M6 68H156" stroke="currentColor" strokeOpacity=".25" strokeDasharray="2 4" />
            <rect x="20" y="80" width="68" height="14" rx="4" fill="var(--ah)" />
            <rect x="115" y="80" width="27" height="14" rx="4" fill="var(--ah)" />
        </>,
    ),
    // rooms_needed([[1, 4], [2, 5], [7, 9]]) is 2: two rows, one per room
    "Rooms Needed": svg(
        <>
            <path d="M6 36H156M6 74H156" stroke="currentColor" strokeOpacity=".25" strokeDasharray="2 4" />
            <rect x="24.5" y="28" width="43.5" height="16" rx="4" fill="var(--ah)" />
            <rect x="111.5" y="28" width="29" height="16" rx="4" fill="var(--ah)" />
            <rect x="39" y="66" width="43.5" height="16" rx="4" fill="var(--ah)" />
        </>,
    ),
    // trapped_water([3, 0, 2, 0, 4]) is 7: the water sits level with the shorter of the two tall columns
    "Rainwater Wall": svg(
        <>
            <rect x="30" y="30" width="102" height="66" fill="var(--ah)" />
            <g fill="currentColor">
                <rect x="4" y="30" width="26" height="66" rx="2" />
                <rect x="68" y="52" width="26" height="44" rx="2" />
                <rect x="132" y="8" width="26" height="88" rx="2" />
            </g>
            <path d="M0 96.5H162" stroke="currentColor" strokeOpacity=".4" />
        </>,
    ),
    // largest_pool([3, 0, 3, 1, 1, 4]) is 4: the pool on the right holds 4, the one on the left 3
    "Largest Pool": svg(
        <>
            <rect x="24.5" y="36" width="32" height="60" fill="currentColor" fillOpacity=".16" />
            <rect x="78.5" y="36" width="59" height="60" fill="var(--ah)" />
            <g fill="currentColor">
                <rect x="2.5" y="36" width="22" height="60" rx="2" />
                <rect x="56.5" y="36" width="22" height="60" rx="2" />
                <rect x="83.5" y="76" width="22" height="20" rx="2" />
                <rect x="110.5" y="76" width="22" height="20" rx="2" />
                <rect x="137.5" y="16" width="22" height="80" rx="2" />
            </g>
            <path d="M0 96.5H162" stroke="currentColor" strokeOpacity=".4" />
        </>,
    ),
    // is_balanced('([]{})') is True: every bracket is joined to the one that closes it
    "Balanced Brackets": svg(
        <>
            <g fill="none">
                <path d="M21 52V34a16 16 0 0 1 16-16h88a16 16 0 0 1 16 16v18" stroke="currentColor" strokeOpacity=".4" strokeWidth="1.6" />
                <path d="M45 52v-6a8 8 0 0 1 8-8h8a8 8 0 0 1 8 8v6M93 52v-6a8 8 0 0 1 8-8h8a8 8 0 0 1 8 8v6" stroke="var(--ah)" strokeWidth="2" />
            </g>
            <g fontSize="26" textAnchor="middle" fill="currentColor">
                {"([]{})".split("").map((ch, i) => (
                    <text key={i} x={21 + i * 24} y="84">
                        {ch}
                    </text>
                ))}
            </g>
        </>,
    ),
    // first_unbalanced('(]') is 1
    "Where It Breaks": svg(
        <>
            {cells(["(", "]"], 32, [1], [], 36)}
            {note(lay(2, 36).c(0), 78, 0, true)}
            {note(lay(2, 36).c(1), 78, 1)}
        </>,
    ),
    // group_anagrams(['rat', 'tar', 'art', 'star', 'tsar', 'cat'])
    "Anagram Groups": svg(
        <>
            {pill(4, 6, "rat", 0)}
            {pill(41, 6, "tar", 0)}
            {pill(78, 6, "art", 0)}
            {pill(4, 39, "star", 1)}
            {pill(48, 39, "tsar", 1)}
            {pill(4, 72, "cat", 2)}
        </>,
    ),
    // find_anagrams('tarxrat', 'rat') is [0, 4]
    "Anagrams Inside a Text": svg(
        <>
            {cells("tarxrat".split(""), 34)}
            {win(7, 0, 2, 34)}
            {win(7, 4, 6, 34)}
            {note(lay(7).c(0), 86, 0)}
            {note(lay(7).c(4), 86, 4)}
        </>,
    ),
    // longest_run([4, 4, 1, 1, 1, 4]) is 3
    "Longest Run": svg(
        <>
            {cells([4, 4, 1, 1, 1, 4], 28, [2, 3, 4])}
            {under(6, 2, 4, 66, 3)}
        </>,
    ),
    // run_lengths([4, 4, 4, 1, 1, 4]) is [[4, 3], [1, 2], [4, 1]]
    "Every Run": svg(
        <>
            {cells([4, 4, 4, 1, 1, 4], 28)}
            {under(6, 0, 2, 66, 3)}
            {under(6, 3, 4, 66, 2)}
            {under(6, 5, 5, 66, 1)}
        </>,
    ),
    // shortest_window('xaybzcab', 'abc') is 'cab'
    "Shortest Covering Window": svg(
        <>
            {cells("xaybzcab".split(""), 36, [5, 6, 7])}
            {win(8, 5, 7, 36)}
        </>,
    ),
    // count_covering_windows('abca', 'ab') is 4: ab, abc, abca, bca
    "Count the Covering Windows": svg(
        <>
            {cells(["a", "b", "c", "a"], 8)}
            {[[0, 1], [0, 2], [0, 3], [1, 3]].map(([a, b], i) => (
                <rect key={i} x={L4.x(a!)} y={48 + i * 12} width={L4.x(b!) + L4.w - L4.x(a!)} height="5" rx="2.5" fill="var(--ah)" />
            ))}
        </>,
    ),
    // longest_unique('abcabd') is 4: cabd
    "Longest Unique Stretch": svg(
        <>
            {cells("abcabd".split(""), 30)}
            {win(6, 2, 5, 30)}
            {note((lay(6).c(2) + lay(6).c(5)) / 2, 84, 4)}
        </>,
    ),
    // longest_k_distinct('aabcbbc', 2) is 5: bcbbc
    "At Most K Different": svg(
        <>
            {cells("aabcbbc".split(""), 30)}
            {win(7, 2, 6, 30)}
            {note(lay(7).c(4), 84, 5)}
        </>,
    ),
    "Largest Number": svg(bars([3, 9, 14, 4], [2])),
    "Second Largest": svg(bars([7, 7, 4], [2])),
    "Top K": svg(bars([3, 9, 14, 4], [1, 2])),
    // products_except_self([2, 3, 4]) is [12, 8, 6]: the middle answer is 2 times 4
    "Everyone Else's Product": svg(
        <>
            {cells([2, 3, 4], 6, [], [1])}
            <path d={`M${L3.c(0)} 34L${L3.c(1) - 4} 64M${L3.c(2)} 34L${L3.c(1) + 4} 64`} stroke="var(--ah)" strokeWidth="2" />
            {cells([12, 8, 6], 66, [1])}
        </>,
    ),
    // products_except_neighbours([2, 3, 4, 5, 6]) is [120, 30, 12, 6, 24]: the middle answer is 2 times 6
    "Skip the Neighbours Too": svg(
        <>
            {cells([2, 3, 4, 5, 6], 6, [], [1, 2, 3])}
            <path d={`M${L5.c(0)} 34L${L5.c(2) - 5} 64M${L5.c(4)} 34L${L5.c(2) + 5} 64`} stroke="var(--ah)" strokeWidth="2" />
            {cells([120, 30, 12, 6, 24], 66, [2])}
        </>,
    ),
    // window_maximums([1, 4, 2, 0, 5, 3], 3): the window over 4, 2, 0 gives 4
    "Window Peaks": svg(
        <>
            {cells([1, 4, 2, 0, 5, 3], 30, [1])}
            {win(6, 1, 3, 30)}
            {note(lay(6).c(2), 84, 4)}
        </>,
    ),
    // window_spreads([4, 2, 12, 3, 8], 3): the first window gives 12 minus 2
    "Window Spread": svg(
        <>
            {cells([4, 2, 12, 3, 8], 30, [2])}
            {win(5, 0, 2, 30)}
            {note(L5.c(1), 84, "12 − 2")}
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
        <div className={"r-face" + (back ? " back" : "") + (ART[c[0]] ? " art" : "")} data-pid={c[3]} title={"Start " + c[0]}>
            <span className="r-head">
                <span className="r-asked">{ASKED[((i % PROBLEMS.length) * 5 + 2) % ASKED.length]}</span>
                <span className="r-level">{c[1]}</span>
            </span>
            {ART[c[0]] && <span className="r-art">{ART[c[0]]}</span>}
            <span className="r-title">{c[0]}</span>
            {(LC[c[0]] || c[1] === "Follow-up") && <span className="r-lc">{LC[c[0]] ? "LeetCode " + LC[c[0]] : "After " + PARENT.get(c[3])}</span>}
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
                    <i>Drag to look around · </i>click a problem to start
                </span>
                <div className="r-mid">
                    <span className="r-count">{start.starting ? "Starting…" : "Thousands of problems · click one to start"}</span>
                    {/* "Thousands of problems" above is a plan, not a count: the app has 11 problems and 12 follow-ups. */}
                    {/* NOT TRUE YET: the problems shown are our own originals, and neither company questions nor
                        the LeetCode import is built. Saaz chose this wording ahead of the feature (2026-12-22).
                        Make it true, or change it, before the page goes public. */}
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
        explanation: "You explained the merge after you wrote it. Give the interviewer your plan before you start typing.",
        example: "I’ll compare each booking with the last one I kept. If they overlap, I’ll extend that booking.",
        connection: "At first, Bridge asks you to talk through your plan. A few interviews later, you start there on your own.",
        then: "Last time you went quiet while you coded. What’s your plan for this one?",
        reply: "I’ll sort the bookings by start time, then work from left to right.",
        later: "Here’s my plan. I’ll keep a map of the numbers I’ve seen and look up the number I need.",
        followUp: "Why a map instead of a set?",
    },
    {
        pick: "I keep missing edge cases.",
        area: "Testing",
        kind: "tests",
        mark: "18:40 · called it done",
        quote: "I think that covers it.",
        explanation: "Both tests passed, but neither checked what happens when one booking starts exactly where another ends.",
        example: "Let me try [1, 3] and [3, 5]. They touch, so I should get one booking back, [1, 5].",
        connection: "Bridge asks you to test the smallest input. On a different problem, you think to try it yourself.",
        then: "Last time a boundary case slipped through. What’s the smallest input you can test?",
        reply: "An empty list. Oh, I’m reading the first booking before I check if there is one.",
        later: "Let me test the smallest case first. One three, target six. I can’t use that three twice.",
        followUp: "What if I add a second three?",
    },
    {
        pick: "I struggle with time complexity.",
        area: "Complexity",
        kind: "cost",
        mark: "21:05 · asked about runtime",
        quote: "It’s n log n… because of the loop?",
        explanation: "You got the runtime right. The loop is linear, though. Sorting is the expensive step.",
        example: "Sorting takes O(n log n). I scan the list once after that, so the total is still O(n log n).",
        connection: "You missed a step in your runtime analysis. Once you account for both steps, Bridge moves on to memory.",
        then: "Last time you counted the loop but missed a step. What runs before this loop?",
        reply: "I sort the bookings first. That’s where the n log n comes from.",
        later: "I’ll count both steps. Building the map takes O(n), and so does the scan on average.",
        followUp: "How much memory does the map need?",
    },
] as const
// where the quiet stretch sits on the sound strip (0 to 1)
const QUIET: [number, number] = [0.3, 0.44]
const STRIP = 72
// a fixed, uneven sound strip: the same every visit, with no library
const stripBar = (k: number) => 0.22 + 0.78 * Math.abs(Math.sin(k * 12.9898) * Math.cos(k * 4.1414 + 1))

function Feedback() {
    const [preview, setPreview] = useState(() => import.meta.env.DEV ? new URLSearchParams(location.search).get("memory") : null)
    const carry = preview !== "opening" && preview !== "current"
    const compare = preview === "carry" || preview === "opening" || preview === "current"
    useEffect(() => {
        if (!compare) return
        const frame = requestAnimationFrame(() => {
            document.getElementById(carry ? "feedback" : "journey")?.scrollIntoView({behavior:"instant"})
        })
        return () => cancelAnimationFrame(frame)
    }, [compare, carry, preview])
    const [i, setI] = useState(0)
    const s = SPOTS[i]!
    return (
        <>
        {compare && <nav className="mp-options" aria-label="Compare memory previews">
            {["current","opening","carry"].map((key,k)=><button type="button" key={key} aria-pressed={preview===key} onClick={()=>{
                const url=new URL(location.href)
                url.searchParams.set("memory",key)
                url.hash = key === "carry" ? "feedback" : "journey"
                history.replaceState(history.state,"",url)
                setPreview(key)

            }}>{["Current","Opening line","Carry forward"][k]}</button>)}
        </nav>}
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
                                    <span className="f-no">0{k + 1}</span>
                                    {x.pick}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="f-step" aria-live="polite">
                        <span className="f-when">This interview</span>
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
                                    <div><i className="ok" />overlap<b>you ran it · passed</b></div>
                                    <div><i className="ok" />sorted<b>you ran it · passed</b></div>
                                    <div className="in"><i />touching<b>never tried · fails</b></div>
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
                            <p className="f-next"><span>Try saying</span>“{s.example}”</p>
                            {carry && <ReportNote index={i}/>}
                        </div>
                    </div>
                    </div>
                </div>
                {carry || preview === "opening" ? <MemoryPreview index={i} carry={carry}/> :
                <div className="f-grid f-more" id="journey">
                    <div className={compare ? "f-memory" : "f-memory rv"}>
                        <h2>An interviewer that <span className="dim">remembers you.</span></h2>
                        <p className="f-intro">{s.connection}</p>
                    </div>
                    <div className="f-flow" role="group" aria-label="Example interview excerpts">
                        <VoiceRidge seed={i * 2} />
                        <div className="f-excerpt">
                            <h3>Next interview <span>Merge Bookings</span></h3>
                            <p><span>Bridge</span>{s.then}</p>
                            <p className="f-you"><span>You</span>{s.reply}</p>
                        </div>
                        <div className={compare ? "f-excerpt" : "f-excerpt rv"}>
                            <h3>A few interviews later <span>Two Sum</span></h3>
                            <p className="f-you"><span>You</span>{s.later}</p>
                            <p><span>Bridge</span>{s.followUp}</p>
                        </div>
                    </div>
                </div>}
            </div>
        </section>
        {import.meta.env.DEV && ["calendar", "trail", "timeline"].includes(new URLSearchParams(location.search).get("roadmap") ?? "") && <Roadmap />}
        </>
    )
}

// Lime try-out: the mountains again, pinned while you scroll. The interview room does three things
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
        borderRadius: `${((narrow ? 18 : 20 * (1 - span(full, 0.8, 1))) / grow).toFixed(1)}px`,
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
                const read = x > 0.08, ask = x > 0.3 && x < 0.5, board = Math.round(span(x, 0.53, 0.63) * 200) / 200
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
    const play = () => {
        setStarted(true)
        void video.current?.play()
    }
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
                                <video ref={video} src="/video/launch-video.mp4" preload="none" playsInline controls={started} tabIndex={started ? 0 : -1} onEnded={() => setStarted(false)} />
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
            {start.starting ? "Starting…" : "Start an interview"}
        </button>
    )
}

function Hero({ start, hear, video }: { start: Start; hear: () => void; video: boolean }) {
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
                            {video ? "Watch the 23-second video" : `Hear a ${Math.floor(TOTAL)}-second example`}
                        </button>
                        <span className="s-free">Free. No sign-in.</span>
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
    const [lime] = useAccent()
    const [scrolled, setScrolled] = useState(false)
    useSmoothScroll()
    const start = useStart()
    // Arriving at /#feedback from another page (the Notes page links here): go to that section.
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
        if (lime) {
            const el = document.getElementById("how")
            if (el) jumpTo(el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * 0.79)
            return void window.setTimeout(() => listenButton.current?.click(), 350)
        }
        const button = listenButton.current
        if (!button) return
        const scene = button.closest("section")
        if (scene) jumpTo(scene.getBoundingClientRect().top + window.scrollY)
        button.focus({ preventScroll: true })
        button.click()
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
                    <nav>
                        <a href="#how">Demo</a>
                        <a href="#feedback">Feedback</a>
                        <a href="#problems">Problems</a>
                        <Link to="/notes">Notes</Link>
                    </nav>
                    <StartButton start={start} />
                </div>
            </header>

            <main>
                <Hero start={start} hear={hear} video={lime} />

                <section className="s-wrap s-say">
                    <p>
                        <Scrub text="You can solve it alone at your desk. Then someone asks you to explain it while you type, and it gets harder. That part takes practice too." />
                    </p>
                </section>

                {lime ? <Tell playButton={listenButton} /> : <Exchange listenButton={listenButton} />}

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
.s-free{font-size:14px;color:rgba(33,32,28,.6)}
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
.s-hear:hover{border-color:#4f46e5;background:#fff;transform:translateY(-1px)}
.s-bars{display:inline-flex;align-items:center;gap:2px;height:16px}
.s-bars i{width:2px;border-radius:2px;background:#4f46e5;animation:s-bar 1.5s ease-in-out infinite}
.s-bars i:nth-child(1){height:6px}
.s-bars i:nth-child(2){height:14px;animation-delay:-.4s}
.s-bars i:nth-child(3){height:9px;animation-delay:-.9s}
.s-bars i:nth-child(4){height:16px;animation-delay:-.2s}
.s-bars i:nth-child(5){height:7px;animation-delay:-.7s}
@keyframes s-bar{50%{transform:scaleY(.45)}}
@media(prefers-reduced-motion:reduce){.s-bars i{animation:none}}
.s-herotext .s-free{order:1;flex-basis:100%;margin-top:-9px}
@media(max-width:860px){
  .s-herotext .s-free{order:0;flex-basis:auto;margin:0}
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
.h-bars.on i{background:#4f46e5;animation:h-bar .9s ease-in-out infinite}
.h-bars.on.you i{background:#21201c}
/* the bars are scaled, not resized: changing a height lays the page out again on every frame */
@keyframes h-bar{0%,100%{transform:scaleY(.13)}50%{transform:scaleY(1)}}
@keyframes h-idle{0%,100%{transform:scaleY(.1)}50%{transform:scaleY(.3)}}
.h-lines{flex:1;display:flex;flex-direction:column;gap:14px;padding:16px;overflow:hidden}
.h-lines .bw-line{grid-template-columns:84px 1fr}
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
.x-top{display:flex;align-items:center;gap:28px;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.6px;text-transform:uppercase;color:rgba(255,255,255,.62)}
.x-clock{margin-left:auto;color:#fff;font-variant-numeric:tabular-nums}
.x-body{flex:1;min-height:0;display:grid;grid-template-columns:1.25fr 1fr;gap:56px;align-items:center}
.x-talk{min-width:0}
.x-before{margin:0 0 34px;min-height:2.7em;max-width:520px;font-size:17px;line-height:1.35;color:rgba(255,255,255,.42);animation:bw-in .5s ease both}
.x-who{display:flex;align-items:center;gap:10px;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.8px;text-transform:uppercase;color:#cfc4ff}
.x-who.you{color:#fff}
.x-bars{display:flex;align-items:center;gap:2px;width:22px;height:16px}
.x-bars i{flex:1;height:16px;transform:scaleY(.19);border-radius:2px;background:currentColor;opacity:.5}
.x-bars.on i{opacity:1;animation:x-bar .7s ease-in-out infinite}
@keyframes x-bar{0%,100%{transform:scaleY(.19)}50%{transform:scaleY(1)}}
.x-say{margin:14px 0 0;min-height:4.4em;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:clamp(28px,3.5vw,50px);line-height:1.1;letter-spacing:-.02em}
.x-say span{opacity:.2;transition:opacity .25s}
.x-say span.on{opacity:1}
.x-switch{background:none;border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:3px 10px;margin:-4px 0;font:inherit;letter-spacing:inherit;text-transform:inherit;color:#fff}
.x-switch:hover{background:rgba(255,255,255,.14)}
.x-listen{background:#fff;border-color:#fff;color:#21201c;padding:12px 20px 12px 36px;position:relative;min-height:44px;font-weight:600;box-shadow:0 4px 18px #21194820}
.x-listen:hover{background:#f1f1ee}
.x-listen::before{content:"";position:absolute;left:17px;top:50%;margin-top:-4px;border-left:7px solid currentColor;border-top:4px solid transparent;border-bottom:4px solid transparent}
.x-listen.on::before{border:0;width:2px;height:8px;box-shadow:4px 0 0 currentColor;background:currentColor;left:16px}
.x-code{container-type:normal!important;border-radius:16px;background:rgba(255,255,255,.93);box-shadow:0 30px 80px rgba(8,10,40,.45);padding:8px 0;min-width:0;overflow:hidden}
.x-code .bw-editor{font-size:13px;line-height:25px}
.x-right{position:relative;min-width:0}
.x-board{position:absolute;left:0;right:0;top:100%;margin-top:14px;padding:16px 0 8px;border-radius:16px;background:rgba(255,255,255,.93);box-shadow:0 30px 80px rgba(8,10,40,.45);
  opacity:0;transform:translateY(14px);transition:opacity .45s ease,transform .45s ease;pointer-events:none}
.x-board.on{opacity:1;transform:none}
.x-brow{display:flex;align-items:center;gap:20px;padding:0 18px 4px}
.x-brow code{flex:none;font-family:"JetBrains Mono",monospace;font-size:13px;color:#21201c}
.x-bout{min-width:68px;color:#4f46e5!important}
.x-bline{position:relative;flex:1;height:10px;margin:0 6px 14px}
.x-bline i{position:absolute;top:0;height:10px;border-radius:5px;transform:scaleX(0);transform-origin:left;transition:transform .5s ease .25s,background .4s,left .4s,width .4s,border-radius .4s}
.x-bline i.a{left:0;width:calc(50% - 2px);background:rgba(33,32,28,.75)}
.x-bline i.b{left:calc(50% + 2px);width:calc(50% - 2px);background:#4f46e5;transition-delay:.6s,0s,0s,0s,0s}
.x-board.on .x-bline i{transform:none}
.x-board.ok .x-bline i{background:#4f46e5}
.x-board.ok .x-bline i.a{width:50%;border-radius:5px 0 0 5px}
.x-board.ok .x-bline i.b{left:50%;width:50%;border-radius:0 5px 5px 0}
.x-bline b{position:absolute;top:15px;transform:translateX(-50%);font-family:"Geist Mono","JetBrains Mono",monospace;font-size:10px;font-weight:400;color:rgba(33,32,28,.45)}
.x-bline b.mid{color:#4f46e5}
/* where the board shows, lift the code so the pair sits in the middle together */
@media(min-width:861px){.x-right{transform:translateY(-56px)}}
/* shorter windows: tighter code, so the board still fits under it */
@media(max-height:830px) and (min-width:861px){.x-code .bw-editor{font-size:12px;line-height:20px}.x-code .x-sees{padding-top:9px;margin-top:4px}.x-board{margin-top:10px;padding-top:12px}}
@media(max-height:600px){.x-board{display:none}.x-right{transform:none}}
@media(max-width:860px) and (max-height:700px){.x-board{display:none}}
.x-sees{display:block;line-height:1.4;margin:8px 0 0;padding:12px 18px 6px;border-top:1px solid rgba(33,32,28,.1);font-family:"DM Sans",sans-serif;font-size:14px;font-weight:500;color:rgba(33,32,28,.5);transition:color .4s}
.x-sees span{display:block;margin-left:18px;color:rgba(33,32,28,.38);transition:color .4s}
.x-sees i{display:inline-block;margin:0 9px 1px 2px;width:7px;height:7px;border-radius:50%;background:rgba(33,32,28,.25);transition:background .4s,box-shadow .4s}
.x-sees.on{color:#21201c}.x-sees.on span{color:rgba(33,32,28,.55)}
.x-sees.on i{background:#4f46e5;box-shadow:0 0 0 4px rgba(79,70,229,.16)}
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
.f-excerpt+.f-excerpt{margin-top:36px;transition-duration:.45s}
.f-more .dim{display:block;color:#666475}
.f-intro{max-width:330px;margin:20px 0 0;font-size:19px;line-height:1.45;color:#4c4a57}
.f-step{min-width:0}
.f-when,.f-excerpt h3,.f-excerpt p span{font:11px "Geist Mono","JetBrains Mono",monospace;letter-spacing:.6px;text-transform:uppercase}
.f-when{display:flex;align-items:center;gap:10px;margin-bottom:20px;color:#4f46e5}
.f-excerpt h3{display:flex;align-items:baseline;justify-content:space-between;margin:0 0 22px;padding-bottom:12px;border-bottom:1px solid #21201c35;color:#282735}
.f-excerpt h3 span{color:#5c5968}
.f-excerpt p{display:grid;grid-template-columns:72px 1fr;align-items:baseline;margin:14px 0 0;font:500 clamp(20px,1.65vw,24px)/1.3 "Inter Display",Inter,sans-serif;letter-spacing:-.015em;text-wrap:pretty}
.f-excerpt p span{color:#5145bd}
.f-excerpt .f-you span{color:#595661}
.f-sheet{max-width:520px}
.f-picks{display:flex;flex-direction:column}
.f-pick{display:flex;align-items:baseline;gap:22px;width:100%;padding:22px 0;border:0;border-top:1px solid rgba(33,32,28,.14);background:none;text-align:left;cursor:pointer;
  font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:clamp(22px,2.5vw,34px);line-height:1.15;letter-spacing:-.015em;color:#575564;transition:color .25s}
.f-pick:last-of-type{border-bottom:1px solid rgba(33,32,28,.14)}
.f-pick::after{content:"→";margin-left:auto;font-size:.72em;opacity:.48;transition:transform .2s}
.f-pick:hover,.f-pick.on::after{color:#4f46e5}
.f-pick:hover::after,.f-pick.on::after{transform:translateX(3px);opacity:1}
.f-pick.on{color:#21201c}
.f-pick:focus-visible{outline:2px solid #4f46e5;outline-offset:4px}
.f-no{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12px;letter-spacing:.6px;color:rgba(33,32,28,.45);transform:translateY(-.5em)}
.f-pick.on .f-no{color:#4f46e5}
.f-sheet{position:relative;background:#fff;border:1px solid rgba(33,32,28,.07);border-radius:20px;box-shadow:0 24px 60px rgba(40,36,80,.11);padding:24px 28px 28px;min-width:0}
.f-top{display:flex;justify-content:space-between;align-items:center}
.f-area,.f-eg,.f-next span{font:11px "Geist Mono",monospace;letter-spacing:.6px;text-transform:uppercase;color:rgba(33,32,28,.55)}
.f-proof{height:112px;margin:20px 0 14px;display:flex;flex-direction:column;animation:bw-in .4s ease both}
.f-mark{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;letter-spacing:.4px;text-transform:uppercase;color:#4f46e5;margin-bottom:12px}
.f-strip{flex:1;display:flex;align-items:center;gap:3px}
.f-strip i{flex:1;min-height:3px;border-radius:2px;background:rgba(33,32,28,.14)}
.f-strip i.in{background:#4f46e5}
.f-rows{flex:1;display:flex;flex-direction:column;justify-content:space-between;font-family:"DM Sans",sans-serif;font-size:14.5px;color:rgba(33,32,28,.55)}
.f-rows>div{display:flex;align-items:center;gap:10px;height:28px;padding:0 10px;border-radius:7px;white-space:pre}
.f-rows>div.in{background:rgba(79,70,229,.09);color:#21201c}
.f-rows i{width:7px;height:7px;border-radius:50%;border:1.5px solid #4f46e5;box-sizing:border-box}
.f-rows i.ok{border-color:rgba(33,32,28,.3);background:rgba(33,32,28,.3)}
.f-rows b{margin-left:auto;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;font-weight:400;letter-spacing:.3px;color:#5b5c6a}
.f-rows>div.in b{color:#4f46e5}
.f-code{font-family:"JetBrains Mono","Geist Mono",monospace;font-size:13px;font-variant-ligatures:none}
.f-coach{animation:bw-in .35s ease both}
.f-quote{margin:0;color:rgba(33,32,28,.58);font-size:14px;line-height:1.45}
.f-explanation{margin:12px 0 0;font-size:16px;line-height:1.45}
.f-next{margin:18px 0 0;padding-top:16px;border-top:1px solid rgba(33,32,28,.1);font:500 clamp(20px,1.7vw,23px)/1.26 "Inter Display",Inter,sans-serif;letter-spacing:-.015em;color:#21201c}
.f-next span{display:block;margin-bottom:9px;color:#4f46e5}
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
@media(hover:none){.r-hint i{display:none}}
.r-hint{max-width:calc(100% - 32px);box-sizing:border-box;position:absolute;left:50%;bottom:26px;transform:translateX(-50%) translateY(calc((1 - var(--hint,0))*10px));opacity:var(--hint,0);pointer-events:none;padding:10px 16px;border-radius:999px;background:rgba(255,255,255,.1);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);color:rgba(255,255,255,.86);font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11.5px;letter-spacing:.5px;text-transform:uppercase;white-space:nowrap}
/* a problem card: a flat white sheet in the hero card's ink and type, no glow or glass, with the company first */
.s-finale{--cb:#f7f7f4;--ci:#21201c;--cd:rgba(33,32,28,.5);--cs:rgba(33,32,28,.72);--cl:rgba(33,32,28,.1);--ca:#4f46e5}
.r-face{cursor:pointer;position:absolute;left:-95px;top:-135px;width:190px;height:270px;box-sizing:border-box;padding:13px 14px;border-radius:10px;display:flex;flex-direction:column;overflow:hidden;
  -webkit-backface-visibility:hidden;backface-visibility:hidden;background:var(--cb);color:var(--ci)}
.r-face.back{transform:rotateY(180deg)}
.s-finale{--ah:#4f46e5;--at:#fff}
.lime .s-finale{--ah:#dff23c;--at:#21201c}
.r-art{display:block;margin-top:6px}
.r-face.art .r-title{margin-top:10px;font-size:19px}
.r-art svg{display:block;width:100%;height:auto;overflow:visible;font-family:"JetBrains Mono",monospace}
.r-ex[hidden]{display:none}
.lime .r-face.art .r-asked{margin-top:auto}
.r-head{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:22px}
.r-asked{font-family:"DM Sans",sans-serif;font-size:14.5px;font-weight:600;line-height:1;letter-spacing:-.2px;white-space:nowrap}
.r-level,.r-lc{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:9px;letter-spacing:.7px;text-transform:uppercase;white-space:nowrap;color:var(--cd)}
.r-lc{margin-top:7px;overflow:hidden;text-overflow:ellipsis}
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
  .x-top{gap:14px;font-size:10px}
  .x-top span:first-child,.x-top span:nth-child(2){display:none}
  .x-body{grid-template-columns:1fr;gap:100px;align-content:center}
  .x-before{margin-bottom:18px;font-size:14px}
  .x-say{font-size:26px;min-height:4.4em}
  .x-switch{margin-left:0}
  .x-code .bw-editor{font-size:10px;line-height:16.5px}
  /* no room under the code on a narrow screen: the board sits just above it instead */
  .x-board{top:auto;bottom:100%;margin:0 0 10px;padding:12px 0 6px;transform:translateY(-10px)}
  .x-brow{gap:12px;padding:0 12px 2px}
  .x-brow code{font-size:11px}
  .x-bout{min-width:54px}
  .x-sees{margin-top:4px;padding:8px 12px 2px;font-size:12px;white-space:nowrap}
  .x-sees span{display:none}
  .t-tick{font-size:9.5px}
  .s-try{padding:90px 0 120px;border-radius:28px 28px 0 0;margin-top:-28px}
  .f-sky{margin:-90px 0 calc(90px - 100vh)}
  .f-grid{grid-template-columns:1fr;gap:40px}
  .f-h1{margin-bottom:26px!important}
  .f-more{margin-top:90px;gap:20px}
  .f-memory,.f-flow{grid-column:auto;grid-row:auto}
  .f-excerpt p{grid-template-columns:59px 1fr;font-size:19px}
  .f-excerpt h3,.f-excerpt p span{font-size:10px}
  .f-intro{margin-top:12px;font-size:17px}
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
/* Acid lime try-out: see accent.ts. Lime is only ever a fill with ink text on it. */
.s-lime{background:none;color:inherit;padding:0 .1em;margin:0 -.1em;border-radius:.12em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
:where(.lime) .s-lime{background:#dff23c}
/* selected text is lime; on a lime element it flips to ink, so a selection always shows */
.lime .lp ::selection{background:#dff23c;color:#21201c}
.lime .lp :is(.s-lime,.s-hear,.s-tellplay,.s-tellsay h2,.x-bout,.f-no,.f-mark,.f-rows>div.in,.f-next span,.r-asked,.bw-ln.hot,.bw-ln.ok,.bw-cite span,.h-voice .bw-label,.a3-liveask)::selection,.lime .lp :is(.s-lime,.s-hear,.s-tellplay,.s-tellsay h2,.x-bout,.f-no,.f-mark,.f-rows>div.in,.f-next span,.r-asked,.bw-ln.hot,.bw-ln.ok,.bw-cite span,.h-voice .bw-label,.a3-liveask) ::selection{background:#21201c;color:#dff23c}
:where(.lime) .s-cta .s-hear{border-color:#21201c;background:#dff23c}
:where(.lime) .s-hear:hover{border-color:#21201c;background:#e9f76a}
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
:where(.lime) .s-bars i{background:#21201c}
:where(.lime) .h-bars.on i{background:#21201c}
:where(.lime) .h-bars.on.you i{background:#7d7c76}
:where(.lime) .x-bout{min-width:0;color:#21201c!important;background:#dff23c;border-radius:4px;padding:1px 5px}
:where(.lime) .x-bline i.b{background:#dff23c;box-shadow:inset 0 1px 0 rgba(33,32,28,.55),inset 0 -1px 0 rgba(33,32,28,.55)}
:where(.lime) .x-board.ok .x-bline i{background:#dff23c;box-shadow:inset 0 1px 0 rgba(33,32,28,.55),inset 0 -1px 0 rgba(33,32,28,.55)}
:where(.lime) .x-bline b.mid{color:#21201c;font-weight:600}
:where(.lime) .x-sees.on i{background:#dff23c;box-shadow:0 0 0 1.5px #21201c}
:where(.lime) .f-when{color:#21201c}
:where(.lime) .f-excerpt p span{color:#21201c}
:where(.lime) .f-excerpt .f-you span{color:#595661}
:where(.lime) .f-pick:hover,:where(.lime) .f-pick.on::after{color:#21201c}
:where(.lime) .f-pick:focus-visible{outline-color:#21201c}
/* the ridge drawing is ink lines, not indigo */
.lime .f-ridge path{stroke:#21201c}
:where(.lime) .f-pick.on .f-no{color:#21201c;background:#dff23c;padding:2px 6px;border-radius:4px}
:where(.lime) .f-mark{color:#21201c;background:#dff23c;align-self:flex-start;padding:2px 6px;border-radius:4px}
:where(.lime) .f-strip i.in{background:#21201c}
:where(.lime) .f-rows>div.in{background:#dff23c}
:where(.lime) .f-rows i{border-color:#21201c}
:where(.lime) .f-rows i.ok{border-color:rgba(33,32,28,.3)}
:where(.lime) .f-rows>div.in b{color:#21201c}
:where(.lime) .f-next span{display:table;padding:2px 6px;border-radius:4px;background:#dff23c;color:#21201c}
/* try-out: the problem cards dark again, as they were before 2026-12-24, without the glow or the glass */
:where(.lime) .s-finale{--cb:#1f1f1c;--ci:#fff;--cd:rgba(255,255,255,.5);--cs:rgba(255,255,255,.74);--cl:rgba(255,255,255,.14);--ca:#21201c}
:where(.lime) .r-face{box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
:where(.lime) .r-out{color:#fff}
:where(.lime) .r-head{display:contents}
:where(.lime) .r-level{min-height:22px;display:flex;align-items:center}
:where(.lime) .r-asked{order:9;align-self:flex-start;margin-top:9px;padding:3px 6px;border-radius:4px;background:#dff23c;color:#21201c;font-size:11px;letter-spacing:0}
/* With lime the violet backdrops go: the demo sits on ink, the feedback section on warm grey. */

`
