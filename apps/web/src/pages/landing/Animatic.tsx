// A rough cut of the launch video, development only, at "/animatic". It follows the storyboard
// in the shared notes (docs/launch-video-storyboard.html): the freeze, the practice, the after,
// then the closing line. 20 bars at 124 beats a minute. Every cut lands on a beat and no shot is
// shorter than a bar. The track and the voices in /animatic are generated with ElevenLabs and
// stand in for a licensed track and real recordings; the hatched boxes mark shots still to film.
// Nothing here ships.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CODE, hl } from "./code";
import { Shader } from "./Landing";

const BPM = 124
const BEAT = 60 / BPM
const BEATS = 80
// the picture holds on the end card for a bar after the music's last bar
const TAIL = 4
// the generated track: its tempo was measured at 124, and its first kick falls this far in
const TRACK = "/animatic/track.mp3"
const TRACK_LEAD = 0.135

const BARS = ["Hands", "The interruption", "The freeze", "The freeze", "The line", "Your desk", "Reads your code", "Draws it", "Draws it", "You, wrong", "You, wrong", "Pushes back", "The fix", "The fix", "Report", "Report", "Again", "You answer", "End card", "End card"]

/* ------------------------------------------------------------------ */
/* Sound. The beat is scheduled up front on the audio clock and the    */
/* picture reads that clock. Voices are started by the picture when    */
/* it reaches their beat, which is close enough for a rough cut.       */
/* ------------------------------------------------------------------ */

function scheduleMusic(ctx: AudioContext, t0: number, from: number, track: AudioBuffer | null) {
    const master = ctx.createGain()
    master.gain.value = 0.42
    master.connect(ctx.destination)
    const at = (beat: number) => t0 + (beat - from) * BEAT

    // The track comes in on bar 5. It goes muffled for the return to the interview room, opens
    // again as the answer starts, and sits lower under the end card before fading out.
    if (track) {
        const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain()
        src.buffer = track
        lp.type = "lowpass"
        lp.frequency.value = from >= 64 && from < 70 ? 320 : 20000
        g.gain.value = from >= 72 ? 0.55 : 0.8
        if (from < 64) {
            lp.frequency.setValueAtTime(20000, at(63.5))
            lp.frequency.exponentialRampToValueAtTime(320, at(64))
        }
        if (from < 70) {
            lp.frequency.setValueAtTime(320, at(69.5))
            lp.frequency.exponentialRampToValueAtTime(20000, at(70))
        }
        if (from < 72) {
            g.gain.setValueAtTime(0.8, at(72))
            g.gain.linearRampToValueAtTime(0.55, at(73))
        }
        g.gain.setValueAtTime(0.55, at(BEATS - 2))
        g.gain.linearRampToValueAtTime(0.0001, at(BEATS + 1.5))
        src.connect(lp)
        lp.connect(g)
        g.connect(ctx.destination)
        const start = Math.max(from, 16)
        src.start(Math.max(ctx.currentTime, at(start) - (start === 16 ? TRACK_LEAD : 0)), start === 16 ? 0 : TRACK_LEAD + (start - 16) * BEAT)
    }

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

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
    // bar 1: typing, and no music. Bars 2 to 4: nothing at all
    for (const k of [0, 0.3, 0.55, 1, 1.2, 1.6, 1.85, 2.25, 2.5, 2.9, 3.2, 3.45, 3.7]) hit(k, 0.22, 0.025, "highpass", 3500)
    // the last two beats of the freeze: a riser into the drop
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
}

type Cue = { beat: number; src: string; rate?: number }
// Bridge's two lines are the landing page's example clips, played a little faster as they are
// there. The interviewer and the candidate's lines were generated for this cut.
const CUES: Cue[] = [
    { beat: 4, src: "/animatic/interviewer.mp3" },
    { beat: 24, src: "/landing/exchange-9.mp3", rate: 1.25 },
    { beat: 38.5, src: "/animatic/you-wrong.mp3" },
    { beat: 45, src: "/landing/exchange-11.mp3", rate: 1.25 },
    { beat: 50.5, src: "/animatic/you-fix.mp3" },
    { beat: 64, src: "/animatic/interviewer.mp3" },
    { beat: 68.4, src: "/animatic/you-after.mp3" },
]

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

/** A shot that still has to be filmed. */
function Footage({ shot, dark = false }: { shot: string; dark?: boolean }) {
    return (
        <div className={"an-footage" + (dark ? " dark" : "")}>
            <span>To film · Saaz</span>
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

function Code({ from, to, hot = false, fixed = false }: { from: number; to: number; hot?: boolean; fixed?: boolean }) {
    return (
        <div className="an-card an-code">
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

function Board({ joined, slim = false }: { joined: boolean; slim?: boolean }) {
    return (
        <div className={"an-card an-board" + (joined ? " ok" : "") + (slim ? " slim" : "")}>
            <code>[1, 3] [3, 5]</code>
            <div className="an-bline"><i className="a" /><i className="b" /><b style={{ left: 0 }}>1</b><b className="mid" style={{ left: "50%" }}>3</b><b style={{ left: "100%" }}>5</b></div>
            <code className="an-out" key={String(joined)}>{joined ? "→ [1, 5]" : "→ ?"}</code>
        </div>
    )
}

/** A spoken line set large, its words arriving as they are said. */
function Spoken({ text, b, from, beats }: { text: string; b: number; from: number; beats: number }) {
    const n = text.split(" ").length
    return <h1 className="an-spoken"><Words text={text} upTo={Math.max(0, Math.ceil(((b - from) / beats) * n))} /></h1>
}

const Tag = ({ children, light = false }: { children: ReactNode; light?: boolean }) => <span className={"an-tag" + (light ? " light" : "")}>{children}</span>
const Sub = ({ children, light = false }: { children: ReactNode; light?: boolean }) => <p className={"an-sub" + (light ? " light" : "")}>{children}</p>

/* ------------------------------------------------------------------ */
/* The cut: what is on screen at each beat                             */
/* ------------------------------------------------------------------ */

type Shot = { id: string; smoke?: boolean; dark?: boolean; body: ReactNode }

function shotAt(b: number): Shot {
    const B = Math.floor(b)

    /* Act 1: the freeze. No music. */
    if (B < 4) {
        return { id: "hands", body: <><Footage shot="Close: hands typing fast. A half-written solution on the laptop" /><Tag>Coding interview · final round</Tag></> }
    }
    if (B < 8) {
        return {
            id: "interrupt",
            body: <><Footage shot="From the side. The typing stops. He looks up at someone we never see" /><Tag>Interviewer, off screen</Tag><Sub>“Wait. What happens on line 7?”</Sub></>,
        }
    }
    if (B < 16) {
        return {
            id: "freeze",
            dark: true,
            body: (
                <>
                    <Footage shot="Face, close, held. He starts to answer and nothing comes" dark />
                    {B >= 12 && <h1 className="an-line">Your practice never <span className="dim">talked back.</span></h1>}
                    <div className="an-flat" aria-hidden>{Array.from({ length: 48 }, (_, i) => <i key={i} />)}</div>
                </>
            ),
        }
    }

    /* Act 2: the practice. The beat drops, and one exchange plays out in four turns. */
    if (B < 20) {
        return {
            id: "line",
            body: <div className="an-center"><h1 className="an-huge"><Words text="An interview is a conversation. Practise one." upTo={B < 18 ? 5 : 7} dimFrom={5} /></h1></div>,
        }
    }
    if (B < 24) {
        return { id: "desk", dark: true, body: <Footage shot="His desk at night. Laptop light on his face, headphones on, typing" dark /> }
    }
    if (B < 30) {
        return {
            id: "reads",
            body: (
                <>
                    <Tag>Bridge · it reads your code as you type</Tag>
                    <div className="an-center an-up"><Code from={3} to={9} hot={B >= 25} /></div>
                    <Sub>“Look at line 7. I'll draw it on the whiteboard.”</Sub>
                </>
            ),
        }
    }
    if (B < 38) {
        return {
            id: "draws",
            body: (
                <>
                    <Tag>Bridge · it draws the example</Tag>
                    <div className="an-center an-up"><Board joined={false} /></div>
                    <Sub>“One slot ends at 3, and the next one starts at 3. What happens?”</Sub>
                </>
            ),
        }
    }
    if (B < 45) {
        return {
            id: "wrong",
            dark: true,
            body: <><Tag light>You</Tag><div className="an-say"><Spoken text="“I guess they'd stay separate, right?”" b={b} from={38.5} beats={4.4} /></div></>,
        }
    }
    if (B < 50) {
        return {
            id: "pushes",
            body: <><Tag>Bridge · it pushes back</Tag><div className="an-say"><Spoken text="“Right, but is there any gap between them?”" b={b} from={45} beats={4.4} /></div></>,
        }
    }
    if (B < 58) {
        const fixed = B >= 54
        return {
            id: "fix",
            body: (
                <>
                    <Tag>You</Tag>
                    <div className="an-center an-up"><Code from={4} to={8} hot fixed={fixed} /><Board joined={fixed} slim /></div>
                    <Sub>“They touch, so they should merge.”</Sub>
                </>
            ),
        }
    }
    if (B < 64) {
        return {
            id: "report",
            body: (
                <>
                    <Tag>Then it tells you what to work on</Tag>
                    <div className="an-center">
                        <div className="an-card an-report">
                            <div className="an-rhead"><span className="an-label">From your report</span><span className="an-score">3/5</span></div>
                            <p>Missed slots that touch. Fixed it as soon as it was asked about.</p>
                            {B >= 60 && <div className="an-cite"><span>12:58</span> “They touch, so they should merge.”</div>}
                        </div>
                    </div>
                </>
            ),
        }
    }

    /* Act 3: the after. Same room, same interruption. */
    if (B < 68) {
        return {
            id: "again",
            body: <><Footage shot="From the side, framed exactly as before. The same voice" /><Tag>Final round · again</Tag><Sub>“Wait. What happens on line 7?”</Sub></>,
        }
    }
    if (B < 72) {
        return {
            id: "answers",
            body: <><Footage shot="Face, close, as in the freeze. This time he answers and keeps working" /><Sub>“Good question. If they touch, then…”</Sub></>,
        }
    }

    /* The line, on the landing page's closing smoke, which fades up from the top as it does there. */
    return {
        id: "end",
        smoke: true,
        dark: true,
        body: (
            <div className="an-end">
                <h1 className="an-huge">Say it out loud <span className="dim">before it counts.</span></h1>
                {B >= 75 && (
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

export function AnimaticPage() {
    // "/animatic?beat=22" opens on a still of that beat, to look at one shot without playing
    const [beat, setBeat] = useState<number | null>(() => {
        const at = new URLSearchParams(location.search).get("beat")
        return at === null || Number.isNaN(Number(at)) ? null : Number(at)
    })
    const [playing, setPlaying] = useState(false)
    const [scale, setScale] = useState(0.5)
    const audio = useRef<AudioContext | null>(null)
    const voices = useRef<HTMLAudioElement[]>([])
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
        voices.current.forEach((v) => v.pause())
        voices.current = []
        setPlaying(false)
    }, [])

    const track = useRef<AudioBuffer | null>(null)
    const play = useCallback(async (from = 0) => {
        stop()
        const ctx = new AudioContext()
        audio.current = ctx
        if (!track.current) {
            try {
                track.current = await ctx.decodeAudioData(await (await fetch(TRACK)).arrayBuffer())
            } catch {
                track.current = null
            }
            // stopped, or started again, while the track was loading
            if (audio.current !== ctx) return
        }
        const t0 = ctx.currentTime + 0.12
        scheduleMusic(ctx, t0, from, track.current)
        setPlaying(true)
        const cues = CUES.filter((c) => c.beat >= from)
        const tick = () => {
            const b = from + (ctx.currentTime - t0) / BEAT
            if (b >= BEATS + TAIL) {
                setBeat(BEATS + TAIL - 0.01)
                return stop()
            }
            while (cues[0] && b >= cues[0].beat) {
                const cue = cues.shift()!
                const voice = new Audio(cue.src)
                voice.playbackRate = cue.rate ?? 1
                voices.current.push(voice)
                void voice.play().catch(() => {})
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
                    {/* mounted only for the end card: the shader does not draw while it is hidden */}
                    {shot?.smoke && <div className="an-bg"><Shader mode={2} /></div>}
                    {shot ? (
                        <div className="an-shot" key={shot.id}>{shot.body}</div>
                    ) : (
                        <div className="an-center an-idle">
                            <span className="an-label">Rough cut · {Math.round(BEATS * BEAT)} seconds · {BPM} bpm</span>
                            <h1 className="an-huge">Press play. <span className="dim">Sound on.</span></h1>
                        </div>
                    )}
                </div>
            </div>
            <div className="an-transport">
                <button type="button" className="an-play" onClick={() => (playing ? stop() : void play(0))}>{playing ? "Stop" : "Play"}</button>
                <div className="an-bars">
                    {BARS.map((name, i) => (
                        <button type="button" key={i} className={beat !== null && Math.floor(beat / 4) === i ? "on" : ""} onClick={() => void play(i * 4)} title={"Play from bar " + (i + 1) + ": " + name}>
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
/* the closing smoke rises from the bottom of the frame and fades in, as at the foot of the landing page */
.an-bg{-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 48%);mask-image:linear-gradient(to bottom,transparent 0,#000 48%);animation:an-fade .7s ease both}
@keyframes an-fade{from{opacity:0}to{opacity:1}}
.an-shot{position:absolute;inset:0}
.an-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:36px}
.an-center.an-up{bottom:120px}
.an-say{position:absolute;inset:0;display:flex;align-items:center;padding:0 110px}
.an-spoken{font-size:132px;max-width:1560px}
.an h1{margin:0;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;letter-spacing:-.025em;line-height:1.02}
.an .dim,.an-word.dim{color:rgba(33,32,28,.5)}
.an-stage.dark .dim{color:rgba(255,255,255,.5)}
.an-word{display:inline-block;white-space:pre;opacity:0}
.an-word.on{opacity:1;animation:an-pop .18s cubic-bezier(.2,.7,.2,1) both}
@keyframes an-pop{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.an-huge{font-size:156px;max-width:1560px;text-align:left}
.an-label{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:26px;letter-spacing:1.6px;text-transform:uppercase;color:rgba(33,32,28,.55)}
.an-tag{position:absolute;left:90px;top:80px;z-index:2;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:30px;letter-spacing:2px;text-transform:uppercase;color:rgba(33,32,28,.7);animation:an-pop .2s ease both}
.an-tag.light{color:rgba(255,255,255,.8)}
.an-sub{position:absolute;left:120px;right:120px;bottom:84px;z-index:2;margin:0;text-align:center;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:52px;line-height:1.15;letter-spacing:-.015em;color:#21201c;animation:an-pop .2s ease both}
.an-sub.light{color:#fff}

.an-footage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;
  background:repeating-linear-gradient(135deg,#d6d5cf 0 22px,#cfcec7 22px 44px);color:#46453f}
.an-footage.dark{background:repeating-linear-gradient(135deg,#2c2c29 0 22px,#262623 22px 44px);color:#d8d7d1}
.an-footage span{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:24px;letter-spacing:1.6px;text-transform:uppercase;opacity:.7}
.an-footage b{font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:44px;letter-spacing:-.01em;max-width:70%}
.an-line{position:absolute;left:96px;top:96px;right:96px;font-size:140px;color:#fff;animation:an-pop .3s cubic-bezier(.2,.7,.2,1) both}
.an-flat{position:absolute;left:96px;right:96px;bottom:110px;display:flex;align-items:center;gap:12px;height:60px}
.an-flat i{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.4)}

.an-card{background:rgba(255,255,255,.95);border:1px solid rgba(0,0,0,.07);border-radius:28px;box-shadow:0 1px 0 rgba(0,0,0,.03),0 30px 70px rgba(33,32,28,.1);color:#21201c;animation:an-pop .2s cubic-bezier(.2,.7,.2,1) both}
.an-code{padding:26px 0;font-family:"JetBrains Mono",monospace;font-variant-ligatures:none;font-size:42px;line-height:78px;color:#334155;white-space:pre;min-width:1320px}
.an-ln{display:flex;padding-right:48px;transition:background .15s}
.an-ln.hot{background:rgba(79,70,229,.1);box-shadow:inset 6px 0 0 #4f46e5}
.an-ln.ok{background:rgba(21,128,61,.1);box-shadow:inset 6px 0 0 #15803d}
.an-no{width:110px;flex:none;text-align:right;padding-right:36px;color:#c4c7cf}
.an-fixed{display:inline-block;color:#15803d;font-weight:700;animation:an-snap .22s cubic-bezier(.2,1.6,.4,1) both}
@keyframes an-snap{from{transform:scale(2.2)}to{transform:none}}
.an .bw-k{color:#8b5cf6}.an .bw-f{color:#0f766e}.an .bw-c{color:#a3a8b3}

.an-board{display:flex;align-items:center;gap:60px;padding:70px 80px 84px;width:1500px}
.an-board.slim{width:1320px;padding:34px 60px 62px;gap:44px}
.an-board code{flex:none;font-family:"JetBrains Mono",monospace;font-size:52px}
.an-board.slim code{font-size:38px}
.an-out{min-width:290px;color:#4f46e5;animation:an-snap .2s cubic-bezier(.2,1.6,.4,1) both}
.an-board.slim .an-out{min-width:210px}
.an-bline{position:relative;flex:1;height:34px}
.an-board.slim .an-bline{height:24px}
.an-bline i{position:absolute;top:0;height:100%;border-radius:17px;transition:all .2s cubic-bezier(.2,.7,.2,1)}
.an-bline i.a{left:0;width:calc(50% - 8px);background:rgba(33,32,28,.75)}
.an-bline i.b{left:calc(50% + 8px);width:calc(50% - 8px);background:#4f46e5}
.an-board.ok .an-bline i{background:#4f46e5}
.an-board.ok .an-bline i.a{width:50%;border-radius:17px 0 0 17px}
.an-board.ok .an-bline i.b{left:50%;width:50%;border-radius:0 17px 17px 0}
.an-bline b{position:absolute;top:calc(100% + 12px);transform:translateX(-50%);font-family:"Geist Mono",monospace;font-weight:400;font-size:26px;color:rgba(33,32,28,.45)}
.an-board.slim .an-bline b{font-size:20px;top:calc(100% + 6px)}
.an-bline b.mid{color:#4f46e5}

.an-report{width:1280px;padding:56px 64px 60px;display:flex;flex-direction:column;gap:30px}
.an-rhead{display:flex;justify-content:space-between;align-items:center}
.an-score{font-family:"JetBrains Mono",monospace;font-weight:700;font-size:40px;color:#b45309}
.an-report p{margin:0;font-family:"Inter Display",Inter,sans-serif;font-weight:500;font-size:68px;line-height:1.1;letter-spacing:-.02em}
.an-cite{padding-top:30px;border-top:1px solid rgba(33,32,28,.12);font-size:40px;color:rgba(33,32,28,.7);animation:an-pop .2s cubic-bezier(.2,.7,.2,1) both}
.an-cite span{font-family:"Geist Mono",monospace;color:#4f46e5;margin-right:18px}

.an-end{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:64px;padding:0 110px;animation:an-fade .4s ease both}
.an-end h1{color:#fff}
.an-sign{display:flex;align-items:center;gap:22px;font-size:46px;color:#fff;animation:an-fade .6s ease both}
.an-sign img{filter:invert(1)}
.an-sign em{font-style:normal;margin-left:40px;font-family:"Geist Mono",monospace;font-size:26px;letter-spacing:1.4px;text-transform:uppercase;color:rgba(255,255,255,.6)}
.an-sign em.todo{color:#e6b566}
.an-idle{align-items:flex-start;padding:0 110px}

.an-transport{flex:none;display:flex;align-items:center;gap:16px;width:100%;height:76px;padding:0 20px;color:#fff;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;letter-spacing:.5px;text-transform:uppercase}
.an-play{flex:none;width:84px;height:36px;border:0;border-radius:999px;background:#fff;color:#21201c;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}
.an-bars{position:relative;flex:1;display:grid;grid-template-columns:repeat(20,minmax(0,1fr));gap:2px;min-width:0}
.an-bars button{display:flex;flex-direction:column;gap:3px;min-width:0;padding:7px 6px;border:0;border-top:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:rgba(255,255,255,.6);font:inherit;font-size:9px;letter-spacing:inherit;text-transform:inherit;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden}
.an-bars button b{font-weight:400;color:rgba(255,255,255,.4)}
.an-bars button.on{border-top-color:#fff;color:#fff;background:rgba(255,255,255,.12)}
.an-bars>i{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#8177ed;pointer-events:none}
.an-time{flex:none;width:54px;text-align:right;font-variant-numeric:tabular-nums}
`
