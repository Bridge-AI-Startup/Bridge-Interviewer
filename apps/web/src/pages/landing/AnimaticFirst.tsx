// The first rough cut of the launch video (2026-12-23), kept to compare against. Development only, at "/animatic-first".
// A rough cut of the launch video, development only, at "/animatic".
// 12 bars at 124 beats a minute (about 23 seconds). Every cut lands on a beat. The beat is a
// stand-in made in the browser, the two voices are the landing page's generated example clips,
// and the hatched boxes mark shots that still have to be filmed. Nothing here ships.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CODE, hl } from "./code";
import { Shader } from "./Landing";

const BPM = 124
const BEAT = 60 / BPM
const BEATS = 48
// the picture holds on the end card for a bar after the music's last bar
const TAIL = 4

// "/animatic-first?tight" swaps bars 3 and 4: the beat keeps building under "Out loud is harder."
// and the stop for the interviewer's question is one bar, not two, with no counted silence.
const TIGHT = new URLSearchParams(location.search).has("tight")
const BARS = TIGHT ? ["Alone", "Alone", "Harder", "The question", "Drop: answer", "Line 7", "Tests", "Whiteboard", "Report", "Out loud", "Out loud", "End card"] : ["Alone", "Alone", "The question", "Silence", "Drop: answer", "Line 7", "Tests", "Whiteboard", "Report", "Out loud", "Out loud", "End card"]

/* ------------------------------------------------------------------ */
/* The stand-in beat. Everything is scheduled up front on the audio    */
/* clock, and the picture reads that clock, so the two cannot drift.   */
/* ------------------------------------------------------------------ */

type Clips = { ask: AudioBuffer | null; answer: AudioBuffer | null }

async function loadClip(ctx: AudioContext, url: string) {
    try {
        const res = await fetch(url)
        if (!res.ok) return null
        return await ctx.decodeAudioData(await res.arrayBuffer())
    } catch {
        return null
    }
}

function scheduleMusic(ctx: AudioContext, t0: number, from: number, clips: Clips) {
    const master = ctx.createGain()
    master.gain.value = 0.6
    master.connect(ctx.destination)
    const at = (beat: number) => t0 + (beat - from) * BEAT

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    const kick = (beat: number, vol: number, cutoff?: number) => {
        if (beat < from) return
        const t = at(beat)
        const o = ctx.createOscillator(), g = ctx.createGain()
        o.frequency.setValueAtTime(150, t)
        o.frequency.exponentialRampToValueAtTime(45, t + 0.12)
        g.gain.setValueAtTime(vol, t)
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
        let out: AudioNode = g
        if (cutoff) {
            const f = ctx.createBiquadFilter()
            f.type = "lowpass"
            f.frequency.value = cutoff
            g.connect(f)
            out = f
        }
        o.connect(g)
        out.connect(master)
        o.start(t)
        o.stop(t + 0.32)
    }
    const hit = (beat: number, vol: number, len: number, type: BiquadFilterType, freq: number) => {
        if (beat < from) return
        const t = at(beat)
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
        s.buffer = noise
        f.type = type
        f.frequency.value = freq
        g.gain.setValueAtTime(vol, t)
        g.gain.exponentialRampToValueAtTime(0.001, t + len)
        s.connect(f)
        f.connect(g)
        g.connect(master)
        s.start(t)
        s.stop(t + len + 0.02)
    }
    const tone = (beat: number, freqs: number[], vol: number, len: number, cutoff: number) => {
        if (beat < from) return
        const t = at(beat)
        const f = ctx.createBiquadFilter(), g = ctx.createGain()
        f.type = "lowpass"
        f.frequency.value = cutoff
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
        g.gain.exponentialRampToValueAtTime(0.001, t + len)
        f.connect(g)
        g.connect(master)
        for (const hz of freqs) {
            for (const detune of [-7, 7]) {
                const o = ctx.createOscillator()
                o.type = "sawtooth"
                o.frequency.value = hz
                o.detune.value = detune
                o.connect(f)
                o.start(t)
                o.stop(t + len + 0.05)
            }
        }
    }
    const voice = (beat: number, buffer: AudioBuffer | null, length?: number) => {
        if (!buffer || beat < from) return
        const t = at(beat)
        const s = ctx.createBufferSource(), g = ctx.createGain()
        s.buffer = buffer
        g.gain.value = 1.7
        if (length) {
            g.gain.setValueAtTime(1.7, t + length - 0.08)
            g.gain.linearRampToValueAtTime(0, t + length)
        }
        s.connect(g)
        g.connect(ctx.destination)
        s.start(t, 0, length)
    }

    // bars 1 and 2: a muffled kick that opens up, with hats coming in
    for (let b = 0; b < 8; b++) {
        kick(b, 0.7, 220 + b * 230)
        if (b >= 4) hit(b + 0.5, 0.08, 0.05, "highpass", 7000)
    }
    // bar 3: nothing but the interviewer. Bar 4: two beats of nothing, then a riser
    if (TIGHT) {
        for (let b = 8; b < 12; b++) {
            kick(b, 0.85)
            hit(b + 0.5, 0.12, 0.06, "highpass", 7000)
            if (b % 2 === 1) hit(b, 0.22, 0.12, "bandpass", 1600)
        }
    }
    voice(TIGHT ? 12 : 8, clips.ask, ASK_SECS)
    if (from <= 14) {
        const t = at(14), len = 2 * BEAT
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
        s.buffer = noise
        s.loop = true
        f.type = "bandpass"
        f.Q.value = 1.2
        f.frequency.setValueAtTime(400, t)
        f.frequency.exponentialRampToValueAtTime(7000, t + len)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.35, t + len)
        s.connect(f)
        f.connect(g)
        g.connect(master)
        s.start(t)
        s.stop(t + len)
    }
    // bars 5 to 11: the drop. A minor to F, kick on every beat, bass and hats off the beat
    const Am = [220, 261.63, 329.63, 392], F = [174.61, 220, 261.63, 329.63]
    for (let b = 16; b < 44; b++) {
        const second = Math.floor((b - 16) / 4) % 2 === 1
        kick(b, 0.95)
        hit(b + 0.5, 0.16, 0.07, "highpass", 7000)
        tone(b + 0.5, [second ? 87.31 : 110], 0.3, 0.2, 520)
        if (b % 4 === 1 || b % 4 === 3) hit(b, 0.3, 0.13, "bandpass", 1600)
        if (b % 4 === 0) tone(b + 0.5, second ? F : Am, 0.05, 0.28, 1500)
        if (b % 4 === 2) tone(b + 0.75, second ? F : Am, 0.05, 0.22, 1500)
    }
    voice(16, clips.answer)
    // bar 12: one held chord
    tone(44, Am, 0.07, 4.5, 1300)
    tone(44, [110], 0.2, 3.5, 300)
}

// How much of the interviewer's clip to play: it opens with "Look at line 7." and then goes on
// to the whiteboard. A guess at where the first sentence ends; check it by ear.
const ASK_SECS = 1.35

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

/** A shot that still has to be filmed. */
function Footage({ who, shot, dark = false, inset = false }: { who: string; shot: string; dark?: boolean; inset?: boolean }) {
    return (
        <div className={"an-footage" + (dark ? " dark" : "") + (inset ? " inset" : "")}>
            <span>To film · {who}</span>
            <b>{shot}</b>
        </div>
    )
}

function Words({ text, upTo, dimFrom }: { text: string; upTo: number; dimFrom?: number }) {
    return (
        <>
            {text.split(" ").map((w, i) => (
                <span key={i} className={"an-word" + (i < upTo ? " on" : "") + (dimFrom !== undefined && i >= dimFrom ? " dim" : "")}>
                    {w}{" "}
                </span>
            ))}
        </>
    )
}

function Code({ from, to, hot = false, fixed = false, big = false }: { from: number; to: number; hot?: boolean; fixed?: boolean; big?: boolean }) {
    return (
        <div className={"an-card an-code" + (big ? " big" : "")}>
            {CODE.slice(from, to).map((l, k) => {
                const i = from + k
                return (
                    <div key={i} className={"an-ln" + (i === 6 && hot ? (fixed ? " ok" : " hot") : "")}>
                        <span className="an-no">{i + 1}</span>
                        <span>
                            {i === 6 ? (
                                <>
                                    {hl("        if start ")}
                                    <span className={fixed ? "an-fixed" : ""} key={String(fixed)}>{fixed ? "<=" : "<"}</span>
                                    {hl(" last[1]:")}
                                </>
                            ) : (
                                hl(l)
                            )}
                        </span>
                    </div>
                )
            })}
        </div>
    )
}

function Chip({ name, pass }: { name: string; pass: boolean }) {
    return (
        <span className={"an-chip" + (pass ? " pass" : "")} key={name + pass}>
            <i />
            {name}
        </span>
    )
}

/* ------------------------------------------------------------------ */
/* The cut: what is on screen at each beat                             */
/* ------------------------------------------------------------------ */

// over: words that stay put while the shots under them change
type Shot = { id: string; bg: 0 | 1 | 2 | 3 | "paper" | "none"; dark?: boolean; body: ReactNode; over?: ReactNode }

function shotAt(b: number): Shot {
    const B = Math.floor(b)

    // bars 1 and 2: practising alone, one shot a beat, the line building a word a beat
    if (B < 8) {
        const line = (
            <h1 className="an-caption" key="alone">
                <Words text="You can solve it alone." upTo={B + 1} />
            </h1>
        )
        const shots: ReactNode[] = [
            <Footage key={0} who="Saaz" shot="Hands on the keyboard, close" />,
            <div className="an-center" key={1}><Code from={0} to={7} /></div>,
            <Footage key={2} who="Saaz" shot="Face lit by the laptop" />,
            <div className="an-center" key={3}><Code from={3} to={9} big /></div>,
            <Footage key={4} who="Saaz" shot="Wide: alone at the desk, headphones on" />,
            <div className="an-center" key={5}><div className="an-chips"><Chip name="overlap" pass /></div></div>,
            <div className="an-center" key={6}><div className="an-chips"><Chip name="overlap" pass /><Chip name="sorted" pass /></div></div>,
            <div className="an-center" key={7}><span className="an-passed">3 of 3 passed</span></div>,
        ]
        return { id: "a" + B, bg: B % 2 ? 0 : "none", body: shots[B], over: line }
    }

    if (TIGHT && B < 12) {
        return { id: "harder", bg: "paper", body: <div className="an-center"><h1 className="an-huge"><Words text="Out loud is harder." upTo={B - 7} dimFrom={2} /></h1></div> }
    }
    if (TIGHT && B < 16) {
        return {
            id: "ask",
            bg: "none",
            dark: true,
            body: (
                <>
                    <Footage who="Saaz" shot="Face. He looks at the screen and says nothing" dark />
                    <div className="an-ask">
                        <span className="an-label light">Interviewer</span>
                        <h1><Words text="Look at line 7." upTo={Math.floor((b - 12) * 1.6) + 1} /></h1>
                    </div>
                </>
            ),
        }
    }

    // bar 3: the music stops and the interviewer asks
    if (B < 12) {
        return {
            id: "ask",
            bg: "none",
            dark: true,
            body: (
                <>
                    <Footage who="Saaz" shot="Face. He looks at the screen and says nothing" dark />
                    <div className="an-ask">
                        <span className="an-label light">Interviewer</span>
                        <h1><Words text="Look at line 7." upTo={Math.floor((b - 8) * 1.6) + 1} /></h1>
                    </div>
                    <div className="an-flat" aria-hidden>{Array.from({ length: 48 }, (_, i) => <i key={i} />)}</div>
                </>
            ),
        }
    }

    // bar 4: two beats of nothing at all, then the line snaps in under the riser
    if (B < 16) {
        const quiet = Math.max(0, (b - 8) * BEAT - ASK_SECS)
        if (B < 14) {
            return {
                id: "quiet",
                bg: "none",
                dark: true,
                body: (
                    <>
                        <Footage who="Saaz" shot="Same shot, held. Still nothing" dark />
                        <div className="an-ask">
                            <span className="an-label light">You · {quiet.toFixed(1)}s of silence</span>
                        </div>
                        <div className="an-flat" aria-hidden>{Array.from({ length: 48 }, (_, i) => <i key={i} />)}</div>
                    </>
                ),
            }
        }
        return {
            id: "harder",
            bg: "paper",
            body: (
                <div className="an-center">
                    <h1 className="an-huge"><Words text="Out loud is harder." upTo={B === 14 ? 2 : 4} dimFrom={2} /></h1>
                </div>
            ),
        }
    }

    // bar 5: the drop. The answer, in a real voice
    if (B < 20) {
        return {
            id: "answer",
            bg: 1,
            dark: true,
            body: (
                <div className="an-split">
                    <Footage who="Saaz" shot="Answering out loud, to the screen" dark inset />
                    <div>
                        <span className="an-label light">You</span>
                        <h1 className="an-say"><Words text="They touch, so they should merge." upTo={Math.floor((b - 16) * 1.6) + 1} /></h1>
                    </div>
                </div>
            ),
        }
    }
    // bar 6: line 7, and the fix
    if (B < 24) {
        return { id: "fix" + (B >= 22), bg: 3, body: <div className="an-center"><Code from={4} to={9} big hot fixed={B >= 22} /></div> }
    }
    // bar 7: the tests go green on three kicks
    if (B < 28) {
        return {
            id: "tests" + (B === 27),
            bg: 0,
            body: (
                <div className="an-center">
                    {B === 27 ? (
                        <span className="an-passed">3 of 3 passed</span>
                    ) : (
                        <div className="an-chips">
                            {["overlap", "touching", "sorted"].map((n, i) => <Chip key={n} name={n} pass={B - 24 >= i} />)}
                        </div>
                    )}
                </div>
            ),
        }
    }
    // bar 8: the whiteboard, where the two slots join
    if (B < 32) {
        const joined = B >= 30
        return {
            id: "board",
            bg: 1,
            dark: true,
            body: (
                <div className="an-center">
                    <div className={"an-card an-board" + (joined ? " ok" : "")}>
                        <code>[1, 3] [3, 5]</code>
                        <div className="an-bline"><i className="a" /><i className="b" /><b style={{ left: 0 }}>1</b><b className="mid" style={{ left: "50%" }}>3</b><b style={{ left: "100%" }}>5</b></div>
                        <code className="an-out" key={String(joined)}>{joined ? "→ [1, 5]" : "→ ?"}</code>
                    </div>
                </div>
            ),
        }
    }
    // bar 9: the report cites the moment
    if (B < 36) {
        return {
            id: "report",
            bg: 3,
            body: (
                <div className="an-center">
                    <div className="an-card an-report">
                        <div className="an-rhead"><span className="an-label">From your report</span><span className="an-score">3/5</span></div>
                        <p>Missed slots that touch. Fixed it as soon as it was asked about.</p>
                        {B >= 34 && <div className="an-cite"><span>12:58</span> “They touch, so they should merge.”</div>}
                    </div>
                </div>
            ),
        }
    }
    // bars 10 and 11: three people, one line each, to camera
    if (B < 44) {
        const k = B < 39 ? 0 : B < 42 ? 1 : 2
        const people: [string, string, string][] = [
            ["Saaz", "To camera, at the desk", "“Sort by start time first.”"],
            ["Friend one", "To camera, different room", "“Wait. What if it's empty?”"],
            ["Friend two", "To camera, different room", "“It's n log n. The sort.”"],
        ]
        const [who, shot, says] = people[k]!
        return { id: "p" + k, bg: "none", body: <><Footage who={who} shot={shot} /><h1 className="an-caption on">{says}</h1></> }
    }
    // bar 12: the end card
    return {
        id: "end",
        bg: 2,
        dark: true,
        body: (
            <div className="an-end">
                <h1 className="an-huge">Say it out loud <span className="dim">before it counts.</span></h1>
                {B >= 46 && (
                    <div className="an-sign">
                        <img src="/logo.png" alt="" width="54" height="54" />
                        <span>Bridge</span>
                        <em>Free. No sign-in.</em>
                        <em className="todo">Address to come</em>
                    </div>
                )}
            </div>
        ),
    }
}

/* ------------------------------------------------------------------ */

export function AnimaticFirstPage() {
    // "/animatic?beat=22" opens on a still of that beat, to look at one shot without playing
    const [beat, setBeat] = useState<number | null>(() => {
        const at = new URLSearchParams(location.search).get("beat")
        return at === null || Number.isNaN(Number(at)) ? null : Number(at)
    })
    const [playing, setPlaying] = useState(false)
    const [scale, setScale] = useState(0.5)
    const audio = useRef<AudioContext | null>(null)
    const raf = useRef(0)

    useEffect(() => {
        const fit = () => setScale(Math.min(window.innerWidth / 1920, (window.innerHeight - 76) / 1080))
        fit()
        window.addEventListener("resize", fit)
        return () => window.removeEventListener("resize", fit)
    }, [])

    const stop = useCallback(() => {
        cancelAnimationFrame(raf.current)
        void audio.current?.close()
        audio.current = null
        setPlaying(false)
    }, [])

    const play = useCallback(async (from = 0) => {
        stop()
        const ctx = new AudioContext()
        audio.current = ctx
        const [ask, answer] = await Promise.all([loadClip(ctx, "/landing/exchange-9.mp3"), loadClip(ctx, "/landing/exchange-6.mp3")])
        // stopped, or started again, while the clips were loading
        if (audio.current !== ctx) return
        const t0 = ctx.currentTime + 0.12
        scheduleMusic(ctx, t0, from, { ask, answer })
        setPlaying(true)
        const tick = () => {
            const b = from + (ctx.currentTime - t0) / BEAT
            if (b >= BEATS + TAIL) {
                setBeat(BEATS + TAIL - 0.01)
                return stop()
            }
            setBeat(Math.max(from, b))
            raf.current = requestAnimationFrame(tick)
        }
        raf.current = requestAnimationFrame(tick)
    }, [stop])

    useEffect(() => {
        const key = (e: KeyboardEvent) => {
            if (e.key !== " ") return
            e.preventDefault()
            if (audio.current) stop()
            else void play(0)
        }
        window.addEventListener("keydown", key)
        return () => {
            window.removeEventListener("keydown", key)
            stop()
        }
    }, [play, stop])

    const shot = beat === null ? null : shotAt(Math.min(beat, BEATS + TAIL - 0.01))
    const secs = (beat ?? 0) * BEAT
    return (
        <div className="an">
            <style>{CSS}</style>
            <div className="an-fit" style={{ width: 1920 * scale, height: 1080 * scale }}>
                <div className={"an-stage" + (shot?.dark ? " dark" : "")} style={{ transform: `scale(${scale})` }}>
                    {[0, 1, 2, 3].map((m) => (
                        <div key={m} className={"an-bg an-bg" + m} style={{ display: shot?.bg === m ? "block" : "none" }}>
                            {/* the closing smoke stays black if it was mounted while hidden, so it mounts when its shot starts */}
                            {(m !== 2 || shot?.bg === 2) && <Shader mode={m} />}
                        </div>
                    ))}
                    {shot ? (
                        <>
                            <div className="an-shot" key={shot.id}>{shot.body}</div>
                            {shot.over}
                        </>
                    ) : (
                        <div className="an-center an-idle">
                            <span className="an-label">Animatic · rough cut · {Math.round(BEATS * BEAT)} seconds · {BPM} bpm</span>
                            <h1 className="an-huge">Press play. <span className="dim">Sound on.</span></h1>
                        </div>
                    )}
                </div>
            </div>
            <div className="an-transport">
                <button type="button" className="an-play" onClick={() => (playing ? stop() : void play(0))}>{playing ? "Stop" : "Play"}</button>
                <div className="an-bars">
                    {BARS.map((name, i) => (
                        <button type="button" key={i} className={beat !== null && Math.floor(beat / 4) === i ? "on" : ""} onClick={() => void play(i * 4)} title={"Play from bar " + (i + 1)}>
                            <b>{i + 1}</b>
                            {name}
                        </button>
                    ))}
                    <i style={{ left: Math.min(100, ((beat ?? 0) / BEATS) * 100) + "%" }} />
                </div>
                <span className="an-time">{secs.toFixed(1)}s</span>
            </div>
        </div>
    )
}

const CSS = `
.an{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0d0d0c;color:#21201c;font-family:"DM Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.an *{box-sizing:border-box}
.an-fit{position:relative;flex:none;overflow:hidden}
.an-stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;overflow:hidden;isolation:isolate;background:#fcfcfa}
.an-stage.dark{background:#161614;color:#fff}
.an-bg{position:absolute;inset:0;z-index:-1}
.an-bg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.an-bg1::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(30,24,70,.5),rgba(12,16,58,.62))}
.an-shot{position:absolute;inset:0}
.an-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:40px}
.an h1{margin:0;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;letter-spacing:-.025em;line-height:1.02}
.an .dim,.an-word.dim{color:rgba(33,32,28,.5)}
.an-stage.dark .dim{color:rgba(255,255,255,.5)}
.an-word{opacity:0}
.an-word.on{opacity:1;animation:an-pop .14s cubic-bezier(.2,.7,.2,1) both}
@keyframes an-pop{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.an-word{display:inline-block;white-space:pre}
.an-huge{font-size:168px;max-width:1500px;text-align:left}
.an-label{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:26px;letter-spacing:1.6px;text-transform:uppercase;color:rgba(33,32,28,.55)}
.an-label.light{color:rgba(255,255,255,.7)}

.an-footage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;
  background:repeating-linear-gradient(135deg,#d6d5cf 0 22px,#cfcec7 22px 44px);color:#46453f;animation:an-cut .1s linear both}
.an-footage.dark{background:repeating-linear-gradient(135deg,#2c2c29 0 22px,#262623 22px 44px);color:#d8d7d1}
.an-footage.inset{position:relative;inset:auto;width:560px;height:720px;border-radius:28px;flex:none}
.an-footage span{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:24px;letter-spacing:1.6px;text-transform:uppercase;opacity:.7}
.an-footage b{font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:44px;letter-spacing:-.01em;max-width:80%}
@keyframes an-cut{from{opacity:.4}to{opacity:1}}
.an-caption{position:absolute;left:96px;bottom:92px;font-size:150px}
.an-caption.on{animation:an-pop .14s cubic-bezier(.2,.7,.2,1) both;font-size:120px}

.an-card{background:rgba(255,255,255,.95);border:1px solid rgba(0,0,0,.07);border-radius:28px;box-shadow:0 40px 110px rgba(20,20,50,.28);color:#21201c;animation:an-pop .16s cubic-bezier(.2,.7,.2,1) both}
.an-code{padding:26px 0;font-family:"JetBrains Mono",monospace;font-variant-ligatures:none;font-size:34px;line-height:60px;color:#334155;white-space:pre;min-width:1180px}
.an-code.big{font-size:46px;line-height:84px;min-width:1480px}
.an-ln{display:flex;padding-right:48px}
.an-ln.hot{background:rgba(79,70,229,.09);box-shadow:inset 6px 0 0 #4f46e5}
.an-ln.ok{background:rgba(21,128,61,.09);box-shadow:inset 6px 0 0 #15803d}
.an-no{width:110px;flex:none;text-align:right;padding-right:36px;color:#c4c7cf}
.an-fixed{display:inline-block;color:#15803d;font-weight:700;animation:an-snap .22s cubic-bezier(.2,1.6,.4,1) both}
@keyframes an-snap{from{transform:scale(2.2)}to{transform:none}}
.an .bw-k{color:#8b5cf6}.an .bw-f{color:#0f766e}.an .bw-c{color:#a3a8b3}

.an-chips{display:flex;gap:56px}
.an-chip{display:inline-flex;align-items:center;gap:26px;padding:34px 54px;border-radius:999px;background:rgba(255,255,255,.95);border:1px solid rgba(0,0,0,.07);box-shadow:0 30px 80px rgba(20,20,50,.2);
  font-family:"JetBrains Mono",monospace;font-size:58px;color:#9ca3af}
.an-chip i{width:30px;height:30px;border-radius:50%;border:4px solid #c4c7cf}
.an-chip.pass{color:#15803d;animation:an-snap .2s cubic-bezier(.2,1.6,.4,1) both}
.an-chip.pass i{background:#15803d;border-color:#15803d}
.an-passed{font-family:"JetBrains Mono",monospace;font-weight:700;font-size:150px;letter-spacing:-.03em;color:#15803d;animation:an-snap .2s cubic-bezier(.2,1.6,.4,1) both}

.an-ask{position:absolute;left:96px;top:96px;right:96px;display:flex;flex-direction:column;gap:26px}
.an-ask h1{font-size:190px;color:#fff}
.an-flat{position:absolute;left:96px;right:96px;bottom:110px;display:flex;align-items:center;gap:12px;height:60px}
.an-flat i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.4)}
.an-split{position:absolute;inset:0;display:flex;align-items:center;gap:90px;padding:0 110px}
.an-say{margin-top:26px!important;font-size:128px;color:#fff;max-width:1050px}

.an-board{display:flex;align-items:center;gap:60px;padding:70px 80px 84px;width:1500px}
.an-board code{flex:none;font-family:"JetBrains Mono",monospace;font-size:52px}
.an-out{min-width:290px;color:#4f46e5;animation:an-snap .2s cubic-bezier(.2,1.6,.4,1) both}
.an-bline{position:relative;flex:1;height:34px}
.an-bline i{position:absolute;top:0;height:34px;border-radius:17px;transition:all .18s cubic-bezier(.2,.7,.2,1)}
.an-bline i.a{left:0;width:calc(50% - 8px);background:rgba(33,32,28,.75)}
.an-bline i.b{left:calc(50% + 8px);width:calc(50% - 8px);background:#4f46e5}
.an-board.ok .an-bline i{background:#4f46e5}
.an-board.ok .an-bline i.a{width:50%;border-radius:17px 0 0 17px}
.an-board.ok .an-bline i.b{left:50%;width:50%;border-radius:0 17px 17px 0}
.an-bline b{position:absolute;top:50px;transform:translateX(-50%);font-family:"Geist Mono",monospace;font-weight:400;font-size:28px;color:rgba(33,32,28,.45)}
.an-bline b.mid{color:#4f46e5}

.an-report{width:1280px;padding:56px 64px 60px;display:flex;flex-direction:column;gap:30px}
.an-rhead{display:flex;justify-content:space-between;align-items:center}
.an-score{font-family:"JetBrains Mono",monospace;font-weight:700;font-size:40px;color:#b45309}
.an-report p{margin:0;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:68px;line-height:1.1;letter-spacing:-.02em}
.an-cite{padding-top:30px;border-top:1px solid rgba(33,32,28,.12);font-size:40px;color:rgba(33,32,28,.7);animation:an-pop .16s cubic-bezier(.2,.7,.2,1) both}
.an-cite span{font-family:"Geist Mono",monospace;color:#4f46e5;margin-right:18px}

.an-end{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:64px;padding:0 110px;animation:an-pop .3s cubic-bezier(.2,.7,.2,1) both}
.an-end h1{color:#fff}
.an-sign{display:flex;align-items:center;gap:22px;font-size:46px;color:#fff;animation:an-pop .2s cubic-bezier(.2,.7,.2,1) both}
.an-sign img{filter:invert(1)}
.an-sign em{font-style:normal;margin-left:40px;font-family:"Geist Mono",monospace;font-size:26px;letter-spacing:1.4px;text-transform:uppercase;color:rgba(255,255,255,.6)}
.an-sign em.todo{color:#e6b566}
.an-idle{align-items:flex-start;padding:0 110px}

.an-transport{flex:none;display:flex;align-items:center;gap:16px;width:100%;height:76px;padding:0 20px;color:#fff;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;letter-spacing:.5px;text-transform:uppercase}
.an-play{flex:none;width:84px;height:36px;border:0;border-radius:999px;background:#fff;color:#21201c;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}
.an-bars{position:relative;flex:1;display:grid;grid-template-columns:repeat(12,1fr);gap:2px}
.an-bars button{display:flex;flex-direction:column;gap:3px;padding:7px 8px;border:0;border-top:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:rgba(255,255,255,.6);font:inherit;font-size:10px;letter-spacing:inherit;text-transform:inherit;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden}
.an-bars button b{font-weight:400;color:rgba(255,255,255,.4)}
.an-bars button.on{border-top-color:#fff;color:#fff;background:rgba(255,255,255,.12)}
.an-bars>i{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#8177ed;pointer-events:none}
.an-time{flex:none;width:54px;text-align:right;font-variant-numeric:tabular-nums}
`
