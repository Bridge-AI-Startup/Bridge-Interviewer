// The third rough cut of the launch video, development only, at "/animatic-3". It is made the
// way the first one was: a beat written here, at 124 beats a minute, with every change on screen
// placed on a beat. The picture is the app's own screens (the room, the report) laid out with
// the app's own styles, and a camera that moves across them, in place of drawn cards. After the
// fix it lands one line of feedback, then runs through other problems, each with a question
// from Bridge. Those questions are written examples. 11 bars, 21 seconds.
// Nothing here ships.
import { useAccent } from "./accent"
import { useCallback, useEffect, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode } from "react";
import { hl } from "./code";
import { Shader } from "./Landing";

const BPM = 124
const BEAT = 60 / BPM
// ?cold drops bars 2 and 3 (the two set-up lines) so the interruption comes straight after bar 1
const COLD = new URLSearchParams(location.search).has("cold")
// ?short is the 15-second cut for promoted posts: it also drops bar 6 (the person's second line)
// and bar 8 (the three things it does), and holds the end card for half as long
const SHORT = new URLSearchParams(location.search).has("short")
/** The stretches of the full cut, in its beats, that the cut being played leaves out. */
const DROPPED: [number, number][] = SHORT ? [[4, 12], [20, 24], [28, 32]] : COLD ? [[4, 12]] : []
const TRIMMED = DROPPED.length > 0
// ?music=N picks the music. 1 the original beat made in the browser, 4 (the default) that beat for
// the opening and the generated track from the drop, 5 the generated track throughout.
// 2 (two-step) and 3 (deep) are other browser-made beats, reachable by address only
const MUSIC = Number(new URLSearchParams(location.search).get("music")) || 4
// ?after=2 or 3 tries another picture for the feedback bar: 1 score bars (default), 2 the room
// rewound to the bug with a circle drawn round it, 3 a row of ticks with one flagged
const AFTER = Number(new URLSearchParams(location.search).get("after")) || 1
// ?you=voice is the exchange without a filmed clip, in case no take works out: the generated
// voice speaks the person's two lines, and the camera tile becomes a small "You" tile with a level
// meter that moves while they speak, as on a call with the camera off. ?you=none means the same
// No clip is the default: Saaz filmed takes on 2026-12-27 and dropped them. `?you=clip` shows the old note for a clip to film
const YOU: "clip" | "voice" = new URLSearchParams(location.search).get("you") === "clip" ? "clip" : "voice"
const YOU_CHOICES: [typeof YOU, string][] = [["clip", "Filmed clip in a tile, with its own voice"], ["voice", "No clip: the generated voice and a level meter"]]
// ?export is for `scripts/export-video.mjs`: the picture alone at its full 1920 by 1080 with no
// controls, timed by the page's clock in place of the sound, which that script steps a frame at a
// time; the sound is rendered apart, by `renderSound`
const EXPORT = new URLSearchParams(location.search).has("export")
// ?tall, with ?export, is the upright 1080 by 1920 frame for phone feeds: the same picture across
// the middle, with the product's line above it and how to try it below, kept clear of the top and
// bottom strips that the feeds' own buttons cover
const TALL = EXPORT && new URLSearchParams(location.search).has("tall")
/** The address of this cut with one setting changed. */
const withParam = (key: string, value: string | number) => {
    const q = new URLSearchParams(location.search)
    q.delete("beat")
    q.set(key, String(value))
    return "?" + q.toString().replace(/=(&|$)/g, "$1")
}
const MUSIC_CHOICES: [number, string][] = [[1, "Original"], [4, "Track after the stop"], [5, "Track throughout"]]
// where the generated track's first beat falls, in seconds
// ?voice=N tries a woman's voice for the person, so the two speakers are easier to tell apart:
// 0 the first voice (a man, like the interviewer), 1 Jessica, 2 Sarah, 3 Laura, 4 Matilda
const VOICES = ["Will", "Jessica", "Sarah", "Laura", "Matilda"]
// Jessica (1) is the default: Saaz picked her on 2026-12-27
const VOICE = Math.min(VOICES.length - 1, Math.max(0, Number(new URLSearchParams(location.search).get("voice") ?? 1) || 0))
const PERSON = (line: "crash" | "check") => `/animatic/person-${line}${VOICE ? "-" + VOICE : ""}.mp3`
const TRACK_LEAD = 0.135
/** A beat of the full cut, as a beat of the cut being played. */
const shift = (beat: number) => DROPPED.reduce((b, [from, to]) => b - Math.max(0, Math.min(beat, to) - from), beat)
/** The other way: a beat of the cut being played, as a beat of the full cut. */
const full = (played: number) => DROPPED.reduce((b, [from, to]) => (b >= from ? b + to - from : b), played)
const dropped = (beat: number) => DROPPED.some(([from, to]) => beat >= from && beat < to)
const BEATS = shift(44)
// the picture holds on the end card for a bar after the music's last bar
const TAIL = SHORT ? 2 : 4

const BARS = ["Alone", "Alone", "Talks back", "The question", "Caught", "The answer", "The fix", "What it does", "Feedback", "The line", "End card"].filter((_, i) => !dropped(i * 4))

const CODE = [
    "def merge_intervals(intervals):",
    "    intervals.sort()",
    "    merged = [intervals[0]]",
    "    for start, end in intervals[1:]:",
    "        last = merged[-1]",
    "        # does it overlap the last one?",
    "        if start < last[1]:",
    "            last[1] = max(last[1], end)",
    "        else:",
    "            merged.append([start, end])",
    "    return merged",
]
const CODE_CHARS = CODE.reduce((n, l) => n + l.length, 0)
// the line the person adds once Bridge asks about an empty list: line 3 reads intervals[0]
const FIX = "    if not intervals: return []"

type Problem = { title: string; level: string; blurb: string; input: string; output: string; code: string[]; hot: number; ask: string }
const MERGE: Problem = {
    title: "Merge Bookings",
    level: "Medium",
    blurb: "A room's bookings are given as a list of [start, end] pairs. Merge every set of bookings that overlap or touch, and return them sorted by start time.",
    input: "[[8, 10], [1, 3], [2, 6]]",
    output: "[[1, 6], [8, 10]]",
    code: CODE,
    hot: 2,
    ask: "What if the list is empty?",
}

/* ------------------------------------------------------------------ */
/* Sound: scheduled up front on the audio clock, which the picture     */
/* then reads, so the two cannot drift.                                */
/* ------------------------------------------------------------------ */

type Clips = { interviewer: AudioBuffer | null; oh: AudioBuffer | null; you: AudioBuffer | null; track: AudioBuffer | null }

async function loadClip(ctx: AudioContext, url: string) {
    try {
        const res = await fetch(url)
        if (!res.ok) return null
        return await ctx.decodeAudioData(await res.arrayBuffer())
    } catch {
        return null
    }
}

// How much of Bridge's landing-page clip to play: it opens with "Look at line 7." and goes on.

function scheduleMusic(ctx: AudioContext, t0: number, from: number, clips: Clips) {
    const master = ctx.createGain()
    master.gain.value = 0.6
    master.connect(ctx.destination)
    const at = (beat: number) => t0 + (shift(beat) - from) * BEAT
    const skip = (beat: number) => dropped(beat) || shift(beat) < from
    // the music dips under a voice and comes back after it
    const duck = (t: number, len: number) => {
        master.gain.setTargetAtTime(0.18, Math.max(ctx.currentTime, t - 0.06), 0.04)
        master.gain.setTargetAtTime(0.6, t + len, 0.12)
    }

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    const kick = (beat: number, vol: number, cutoff?: number) => {
        if (skip(beat)) return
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
        if (skip(beat)) return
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
        if (skip(beat)) return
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
        if (!buffer || skip(beat)) return
        const t = at(beat), len = length ?? buffer.duration
        const s = ctx.createBufferSource(), g = ctx.createGain()
        s.buffer = buffer
        // eased in and out, so a line never starts or stops on a click
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(2.2, t + 0.04)
        g.gain.setValueAtTime(2.2, t + len - 0.08)
        g.gain.linearRampToValueAtTime(0, t + len)
        s.connect(g)
        g.connect(ctx.destination)
        s.start(t, 0, len)
        if (beat >= 16) duck(t, len)
    }

    // bars 1 and 2: a muffled kick that opens up, with hats coming in
    const synthIntro = !(MUSIC === 5 && clips.track)
    for (let b = 0; synthIntro && b < 8; b++) {
        kick(b, 0.7, 220 + b * 230)
        if (b >= 4) hit(b + 0.5, 0.08, 0.05, "highpass", 7000)
    }
    // bar 3: the build. Kick wide open, hats, a clap on two and four
    for (let b = 8; synthIntro && b < 12; b++) {
        kick(b, 0.85)
        hit(b + 0.5, 0.12, 0.06, "highpass", 7000)
        if (b % 2 === 1) hit(b, 0.22, 0.12, "bandpass", 1600)
    }
    // bar 4: everything stops for the interviewer, then a riser over the last two beats
    voice(12, clips.interviewer)
    if (shift(14) >= from) {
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
    // bars 5 to 14: the drop. A minor to F, kick on every beat, bass and hats off the beat
    const Am = [220, 261.63, 329.63, 392], F = [174.61, 220, 261.63, 329.63]
    const second = (b: number) => Math.floor((b - 16) / 4) % 2 === 1
    if (MUSIC === 2) {
        // two-step: the kick skips, a clap on two and four, shuffled hats, a bass that answers it
        for (let bar = 16; bar < 40; bar += 4) {
            const root = second(bar) ? 87.31 : 110
            kick(bar, 0.95)
            kick(bar + 2.5, 0.9)
            hit(bar + 1, 0.34, 0.14, "bandpass", 1700)
            hit(bar + 3, 0.34, 0.14, "bandpass", 1700)
            for (let k = 0; k < 16; k++) hit(bar + k / 4 + (k % 2 ? 0.04 : 0), k % 4 === 2 ? 0.17 : 0.07, 0.04, "highpass", 8000)
            for (const [at, hz] of [[0.75, root], [1.5, root * 1.5], [3.25, root], [3.75, root * 1.19]] as [number, number][]) tone(bar + at, [hz], 0.32, 0.22, 600)
            tone(bar + 1.5, second(bar) ? F : Am, 0.06, 0.3, 1800)
        }
    } else if (MUSIC === 3) {
        // deep: a rounder kick, an open hat off the beat, a held pad, a bass that walks
        for (let bar = 16; bar < 40; bar += 4) {
            const root = second(bar) ? 87.31 : 110
            tone(bar, second(bar) ? [174.61, 220, 261.63, 329.63, 392] : [220, 261.63, 329.63, 392, 493.88], 0.03, 1.95, 900)
            for (let k = 0; k < 4; k++) {
                kick(bar + k, 0.85, 900)
                hit(bar + k + 0.5, 0.14, 0.16, "highpass", 6000)
                tone(bar + k + 0.5, [k === 3 ? root * 1.5 : root], 0.34, 0.24, 420)
            }
            hit(bar + 1.75, 0.2, 0.05, "bandpass", 2600)
            hit(bar + 3.5, 0.2, 0.05, "bandpass", 2600)
        }
    } else if (MUSIC >= 4 && clips.track) {
        // the generated house track runs under the whole cut: muffled and opening up through the
        // set-up, silent for Bridge's question, full from the drop, faded under the held chord
        const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain()
        src.buffer = clips.track
        lp.type = "lowpass"
        const now = ctx.currentTime, stop = at(12), drop = at(16), end = at(40)
        if (MUSIC === 5 && stop > now) {
            lp.frequency.setValueAtTime(260, now)
            lp.frequency.exponentialRampToValueAtTime(5000, stop)
            g.gain.setValueAtTime(1.1, now)
            g.gain.setValueAtTime(1.1, stop - 0.03)
            g.gain.linearRampToValueAtTime(0, stop)
        } else {
            g.gain.setValueAtTime(drop > now ? 0 : 1.3, now)
        }
        if (drop > now) {
            lp.frequency.setValueAtTime(20000, drop)
            g.gain.setValueAtTime(0, drop - 0.005)
            g.gain.linearRampToValueAtTime(1.3, drop)
        } else {
            lp.frequency.setValueAtTime(20000, now)
        }
        g.gain.setValueAtTime(1.3, end)
        g.gain.linearRampToValueAtTime(0, end + 0.5)
        src.connect(lp)
        lp.connect(g)
        g.connect(master)
        src.start(t0, TRACK_LEAD + from * BEAT)
        src.stop(end + 0.6)
    } else {
        for (let b = 16; b < 40; b++) {
            kick(b, 0.95)
            hit(b + 0.5, 0.16, 0.07, "highpass", 7000)
            tone(b + 0.5, [second(b) ? 87.31 : 110], 0.3, 0.2, 520)
            if (b % 4 === 1 || b % 4 === 3) hit(b, 0.3, 0.13, "bandpass", 1600)
            if (b % 4 === 0) tone(b + 0.5, second(b) ? F : Am, 0.05, 0.28, 1500)
            if (b % 4 === 2) tone(b + 0.75, second(b) ? F : Am, 0.05, 0.22, 1500)
        }
    }
    // the answer, a beat into bar 6
    voice(17, clips.oh)
    voice(21, clips.you)
    // the fix: an extra hit as the operator changes, and a softer one as the line goes green
    hit(24, 0.5, 0.18, "bandpass", 2400)
    hit(26, 0.3, 0.12, "highpass", 5000)
    // a hit under each thing it does
    for (const b of [28, 29, 30, 32]) hit(b, 0.34, 0.14, "bandpass", 2400)
    // the last bar: one held chord
    tone(40, Am, 0.07, 4.5, 1300)
    tone(40, [110], 0.2, 3.5, 300)
}

/* ------------------------------------------------------------------ */
/* The app's screens, at 1280 by 720 as on a laptop, built from the    */
/* app's own classes (panel, label, chip, hairline).                   */
/* ------------------------------------------------------------------ */

const W = 1280, H = 720

function Bar({ right }: { right: ReactNode }) {
    return (
        <div className="hairline flex h-12 flex-none items-center gap-3 border-b bg-white/80 px-4">
            <img src="/logo.png" alt="" width="20" height="20" />
            <span className="text-[15px] font-medium">Bridge</span>
            <div className="ml-auto flex items-center gap-4">{right}</div>
        </div>
    )
}

type RoomState = {
    typed: number
    hot: boolean
    /** How much of the fix has been typed in, 0 to 1. */
    fixed: number
    /** How many lines the interviewer has written on the board; a fraction is a line being typed. */
    board: number
    run: "none" | "running" | "passed"
    /** The lit line has crashed: it turns red and shows the error beside it. */
    crash?: boolean
    problem?: Problem
    /** The call chip is drawn large over the picture instead, so the bar leaves its own out. */
    noChip?: boolean
}

const BOARD = ["intervals = []"]

function Room({ typed, hot, fixed, board, run, crash, noChip, problem = MERGE }: RoomState) {
    // how many characters come before each line, to type the code in from the top
    const code = problem.code
    const before = code.map((_, i) => code.slice(0, i).reduce((n, l) => n + l.length, 0))
    return (
        <div className="flex h-full flex-col bg-paper text-ink">
            <Bar
                right={
                    <>
                        <span className="chip chip-mark text-accent a3-lime" style={noChip ? { visibility: "hidden" } : undefined}><img src="/logo.png" alt="" width="13" height="13" />Interviewer on the call</span>
                        <span className="font-mono text-xs text-ink/50">31:42</span>
                        <span className="rounded-full border border-black/15 px-3 py-1 text-xs">End interview</span>
                    </>
                }
            />
            <div className="flex min-h-0 flex-1 gap-4 p-4">
                <div className="flex w-[444px] flex-none flex-col gap-4">
                    <section className="panel space-y-3 p-5">
                        <div>
                            <p className="label">{problem.level}</p>
                            <h2 className="mt-1 text-[26px] leading-[1.1] tracking-[-.015em]">{problem.title}</h2>
                        </div>
                        <p className="text-sm leading-[1.55] text-ink/80">{problem.blurb}</p>
                        <div className="rounded-[10px] border border-black/[.07] bg-black/[.02] p-3 font-mono text-xs leading-5 text-slate-700">
                            <div><span className="text-ink/40">Input: </span>{problem.input}</div>
                            <div><span className="text-ink/40">Output: </span>{problem.output}</div>
                        </div>
                    </section>
                    <section className={"panel flex min-h-0 flex-1 flex-col transition-colors" + (board > 0 ? " border-accent a3-board-on" : "")}>
                        <div className="hairline flex h-11 flex-none items-center justify-between border-b px-4">
                            <h2 className="font-sans text-sm font-semibold tracking-normal">Board</h2>
                            <span className={board > 0 ? "chip chip-pulse text-accent a3-lime" : "label"}>{board > 0 ? "The interviewer wrote here" : "Not run or tested"}</span>
                        </div>
                        <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
                            {board > 0 ? (
                                <pre className="whitespace-pre rounded-[10px] bg-accent/[.07] px-3 py-2 font-mono text-[15px] leading-relaxed text-indigo-950 shadow-[inset_2px_0_0_var(--color-accent)] a3-hl">{BOARD.map((line, i) => line.slice(0, Math.round(Math.max(0, Math.min(1, board - i)) * line.length))).filter((line, i) => board > i && (line || i === 0)).join("\n")}{board % 1 > 0 && <span className="a3-caret" />}</pre>
                            ) : (
                                <p className="text-sm text-ink/50">The interviewer writes examples here.</p>
                            )}
                            <div className="min-h-[56px] flex-1 rounded-[10px] border border-black/10 px-3 py-2 font-mono text-[13px] text-ink/35">Your notes. Work an example through here; the interviewer can see it.</div>
                        </div>
                    </section>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <div className="panel min-h-0 flex-1 overflow-hidden pt-2 font-mono text-[13.5px] leading-[23px] text-slate-700 [font-variant-ligatures:none]">
                        {[...code.slice(0, 1).map((line, i) => ({ line, i, added: false })), ...(fixed > 0 ? [{ line: FIX.slice(0, Math.round(fixed * FIX.length)), i: -1, added: true }] : []), ...code.slice(1).map((line, i) => ({ line, i: i + 1, added: false }))].map((row, n) => {
                            const shown = row.added ? row.line.length : Math.max(0, Math.min(row.line.length, typed - before[row.i]!))
                            const mark = row.i === problem.hot && hot && fixed < 1
                            return (
                                <div key={row.added ? "fix" : row.i} className={"flex whitespace-pre" + (row.added ? " bg-pass/10 shadow-[inset_3px_0_0_var(--color-pass)]" : mark ? (crash ? " a3-crash bg-red-600/10 shadow-[inset_3px_0_0_#dc2626]" : " bg-accent/10 shadow-[inset_3px_0_0_var(--color-accent)] a3-hl") : "")}>
                                    <span className="w-14 flex-none pr-5 text-right text-slate-300">{n + 1}</span>
                                    <span>{hl(row.line.slice(0, shown))}{row.added && fixed < 1 && <span className="a3-caret" />}{mark && crash && <b className="ml-6 font-normal text-red-600">IndexError</b>}</span>
                                </div>
                            )
                        })}
                    </div>
                    <div className="panel flex flex-none items-center gap-2 px-3 py-2.5">
                        <span className="rounded-full border border-black/15 px-3 py-1.5 text-xs">Run examples</span>
                        <span className="rounded-full bg-ink px-3 py-1.5 text-xs text-white">{run === "running" ? "Running…" : "Run hidden tests"}</span>
                        <span className={"ml-auto font-mono text-[11px]" + (run === "passed" ? " font-bold text-pass" : " text-ink/45")}>{run === "passed" ? "12 of 12 passed" : "Not run yet"}</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

/* ------------------------------------------------------------------ */
/* The cut: what is on screen at each beat                             */
/* ------------------------------------------------------------------ */

/** Where the camera looks on a 1280 by 720 screen, and how far in it is. */
type Cam = { x: number; y: number; zoom: number; ms?: number }
const WIDE: Cam = { x: W / 2, y: H / 2, zoom: 1 }
const THE_LINE: Cam = { x: 760, y: 180, zoom: 2.3 }
const THE_FIX: Cam = { x: 740, y: 150, zoom: 2.7 }
const THE_BOARD: Cam = { x: 238, y: 468, zoom: 2.1 }

type Frame = {
    screen: "room" | "type" | "end"
    smoke?: boolean
    cam?: Cam
    room?: RoomState
    dim?: boolean
    /** Huge type across the frame while the room stays visible behind it. */
    big?: boolean
    /** Full-frame words, on paper or on ink. */
    words?: ReactNode
    dark?: boolean
    /** A word in the corner, and a spoken line along the bottom. */
    label?: string
    sub?: string
    /** What Bridge is saying, in its speech bubble over the room. */
    bubble?: ReactNode
    /** The person on the call, in a corner tile: what they are doing in this shot. */
    tile?: string
    /** The person is speaking: the voice-only tile's meter moves. */
    talking?: boolean
}

function Words({ text, upTo, dimFrom }: { text: string; upTo: number; dimFrom?: number }) {
    return (
        <>
            {text.split(" ").map((w, i) => (
                <span key={i} className={"a3-word" + (i < upTo ? " on" : "") + (dimFrom !== undefined && i >= dimFrom ? " dim" : "")}>
                    {w}{" "}
                </span>
            ))}
        </>
    )
}

const ROOM: RoomState = { typed: CODE_CHARS, hot: false, fixed: 0, board: 0, run: "none" }

function frameAt(played: number): Frame {
    const b = full(played)
    const B = Math.floor(b)

    // the first frame already has a few lines typed and the caption up, so it does not open on an empty editor
    // bars 1 to 3 are one shot: the code keeps typing itself in while the three lines land over it,
    // so that when Bridge cuts in it is cutting into something
    const typing: RoomState = { ...ROOM, typed: Math.floor(Math.min(1, 0.16 + 0.84 * (b / (TRIMMED ? 3.8 : 11.6))) * CODE_CHARS) }
    const working: Cam = { x: 760, y: 300, zoom: b < 0.2 ? 1 : 1.25, ms: 1900 }
    if (B < 4) return { screen: "room", cam: working, room: typing, words: <h1 className="a3-does plain">Coding interview coming up?</h1> }
    if (B < 8) return { screen: "room", cam: working, room: typing, dim: true, big: true, words: <h1 className="a3-huge"><Words text="You can practice alone." upTo={B - 3} /></h1> }
    if (B < 12) return { screen: "room", cam: working, room: typing, dim: true, big: true, words: <h1 className="a3-huge"><Words text="But an interview talks back." upTo={B === 8 ? 1 : B - 6} dimFrom={3} /></h1> }
    // bar 4: the music stops. Bridge cuts in, in a speech bubble over the room, as the camera
    // starts towards the line it is asking about
    if (B < 16) {
        return {
            screen: "room",
            // one shot for the whole bar, eased back just far enough to hold the code and the board
            // together, so nothing cuts while it speaks; it writes the one case down slowly
            cam: { x: b < 12.1 ? 760 : 500, y: b < 12.1 ? 300 : 370, zoom: b < 12.1 ? 1.25 : 1.3, ms: 1100 },
            room: { ...ROOM, board: B < 13 ? 0 : b < 15 ? Math.min(0.999, Math.max(0.08, (b - 13) / 2)) : 1 },
            bubble: <Words text="Wait. What if the list is empty?" upTo={Math.floor((b - 12) * 2.2) + 1} />,
        }
    }
    // The exchange is three things only: it asked, they answered, it worked.
    // bar 5: the drop. The line that breaks lights up, and the person sees it
    if (B < 20) return { screen: "room", cam: THE_LINE, room: { ...ROOM, hot: true, crash: B >= 17 }, label: "You", sub: b >= 17 ? "Oh. It crashes." : undefined, tile: "Looks at the line. “Oh. It crashes.”", talking: b >= 17 && b < 20, bubble: B < 17 ? <Words text="Wait. What if the list is empty?" upTo={9} /> : undefined }
    // bar 6: they say what they will do about it
    if (B < 24) return { screen: "room", cam: THE_LINE, room: { ...ROOM, hot: true, crash: true }, label: "You", sub: b >= 21 ? "I need to check for that first." : undefined, tile: "Says the answer out loud", talking: b >= 21 && b < 23.5 }
    // bar 7: the fix, a whole new line typed in, then green
    if (B < 26) return { screen: "room", cam: THE_FIX, room: { ...ROOM, hot: true, crash: true, fixed: Math.min(0.999, Math.max(0.03, (b - 24) / 1.7)) }, tile: "Typing. Starts to smile" }
    if (B < 28) return { screen: "room", cam: THE_FIX, room: { ...ROOM, hot: true, fixed: 1, run: "passed" }, tile: "Half a smile" }
    // bars 9 and 10: what it does, said plainly, three things, one a beat, two words each; the third holds for the last beat of the bar, each on the part of
    // the room that does it
    if (B < 32) {
        const done: RoomState = { ...ROOM, hot: true, fixed: 1, board: 1, run: "passed" }
        const [say, cam] = ([
            ["It talks.", { x: 1010, y: 60, zoom: 2.4 }],
            ["It reads.", THE_LINE],
            ["It writes.", THE_BOARD],
        ] as [string, Cam][])[Math.min(2, B - 28)]!
        // the bar's last beat pulls back to the whole room, so the hold after the third has motion
        if (B === 31) return { screen: "room", cam: WIDE, room: done }
        return { screen: "room", cam, room: done, words: <h1 className="a3-does" key={say}>{say}</h1> }
    }
    // what you get at the end: the report's six scores as bars that rise on the beat. Five stand
    // tall, one stops short and lights up, so "what to fix" needs no reading
    if (B < 36 && AFTER === 2) {
        const line = <h1 className="a3-does plain">Then it tells you what to fix.</h1>
        if (B === 32) return { screen: "room", cam: WIDE, room: { ...ROOM, fixed: 1, run: "passed" }, words: line }
        return {
            screen: "room",
            cam: THE_LINE,
            room: { ...ROOM, hot: B >= 34 },
            words: (
                <>
                    {line}
                    {B >= 34 && <svg className="a3-circle" viewBox="0 0 1920 1080"><ellipse cx="640" cy="372" rx="470" ry="66" pathLength="1" transform="rotate(-2 640 372)" /></svg>}
                </>
            ),
        }
    }
    if (B < 36 && AFTER === 3) {
        const up = (B - 31) * 2
        return {
            screen: "type",
            words: (
                <div className="a3-after">
                    <h1 className="a3-huge"><Words text="Then it tells you what to fix." upTo={B === 32 ? 2 : B === 33 ? 4 : 7} dimFrom={4} /></h1>
                    <div className="a3-ticks">
                        {[0, 1, 2, 3, 4, 5].map(n => (
                            <div key={n} className={"tick" + (n < up ? " up" : "") + (n === 3 ? " miss" : "") + (n === 3 && B >= 35 ? " fix" : "")}>
                                <svg viewBox="0 0 24 24">{n === 3 ? <path d="M12 6v7M12 17.2v.3" /> : <path d="M6 12.5l4 4 8-9" />}</svg>
                                {n === 3 && <span>Edge cases</span>}
                            </div>
                        ))}
                    </div>
                </div>
            ),
        }
    }
    if (B < 36) {
        const up = (B - 31) * 2
        return {
            screen: "type",
            words: (
                <div className="a3-after">
                    <h1 className="a3-huge"><Words text="Then it tells you what to fix." upTo={B === 32 ? 2 : B === 33 ? 4 : 7} dimFrom={4} /></h1>
                    <div className="a3-bars6">
                        {[5, 4, 5, 2, 4, 5].map((score, n) => (
                            <div key={n} className={"bar" + (n < up ? " up" : "") + (n === 3 && B >= 35 ? " fix" : "")} style={{ height: score * 76 }}>
                                {n === 3 && <span>Edge cases</span>}
                            </div>
                        ))}
                    </div>
                </div>
            ),
        }
    }
    // the closing line on plain black; the smoke from the foot of the landing page arrives with
    // the logo, on the held chord
    return {
        screen: "end",
        dark: true,
        smoke: B >= 40,
        words: (
            <div className="a3-end">
                <h1 className="a3-huge"><Words text="Say it out loud before it counts." upTo={SHORT ? Math.min(7, Math.floor((b - 36) * 2) * 2 + 2) : B === 36 ? 2 : B === 37 ? 4 : B === 38 ? 6 : 7} dimFrom={4} /></h1>
                {/* everything under the line lands together on the held chord, with the smoke */}
                <div className={"a3-foot" + (B >= (SHORT ? 38 : 40) ? " on" : "")}>
                    <div className="a3-sign">
                        <img src="/logo.png" alt="" width="54" height="54" />
                        <span>Bridge</span>
                        <em>Free. No sign-in.</em>
                        <em className="url">bridge-jobs.com</em>
                    </div>
                    {/* the landing page's line, in Saaz's wording; it has to stay true of the founders */}
                    <div className="a3-offers">
                        <span>Used to get offers from</span>
                        <img src="/landing/logos/stripe.svg" alt="Stripe" style={{ height: 52 }} />
                        <img src="/landing/logos/amazon.svg" alt="Amazon" style={{ height: 52, marginTop: 12 }} />
                        <img src="/landing/logos/microsoft.svg" alt="Microsoft" style={{ height: 41 }} />
                    </div>
                </div>
            </div>
        ),
    }
}

// The app's screens are laid out at 1280 wide and shown at one and a half times that.
const FIT = 1920 / W
function camera(cam: Cam): CSSProperties {
    const s = FIT * cam.zoom
    return { transform: `translate(${960 - cam.x * s}px, ${540 - cam.y * s}px) scale(${s})`, transitionDuration: (cam.ms ?? 260) + "ms" }
}

/* ------------------------------------------------------------------ */

// The interview room by itself, for the landing page's scroll scene. The page drives all of it
// from the scroll: where the camera is, whether the interviewer is asking, how much is on the board.
// `view` is for narrow screens: the frame takes `ratio` and shows only the part of the room that is `w` wide around (x, y)
export function RoomView({ read, ask, board, view, ratio }: { read: boolean; ask: boolean; board: number; view?: { x: number; y: number; w: number }; ratio?: string }) {
    const box = useRef<HTMLDivElement | null>(null)
    const [size, setSize] = useState({ w: 640, h: 360 })
    useEffect(() => {
        const el = box.current
        if (!el) return
        const fit = () => setSize({ w: el.clientWidth, h: el.clientHeight })
        fit()
        const ro = new ResizeObserver(fit)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])
    const scale = size.w / (view ? view.w : W)
    // the room's edges never come inside the frame; a frame taller than the room centres it
    const seenH = size.h / scale
    const tx = view ? Math.min(0, Math.max(view.w - W, view.w / 2 - view.x)) : 0
    const ty = !view ? 0 : seenH >= H ? (seenH - H) / 2 : Math.min(0, Math.max(seenH - H, seenH / 2 - view.y))
    return (
        <div className={"a3-live" + (view ? " a3-liveview" : "")} ref={box} aria-hidden="true" style={view ? { aspectRatio: ratio } : undefined}>
            <style>{CSS}</style>
            <div className="a3-livefit" style={{ transform: `scale(${scale}) translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)` }}>
                <div className="a3-livecam">
                    <Room typed={CODE_CHARS} hot={read} fixed={0} board={board <= 0 ? 0 : board >= 1 ? 1 : Math.max(0.08, board * 0.999)} run="none" />
                </div>
                <div className={"a3-liveask" + (ask ? " on" : "")}>
                    <b>Bridge</b>
                    Wait. What if the list is empty?
                    <span>{Array.from({ length: 16 }, (_, k) => <i key={k} style={{ animationDelay: `${-((k * 137) % 900)}ms` }} />)}</span>
                </div>
            </div>
        </div>
    )
}

export function AnimaticThreePage() {
    const [lime, flipAccent] = useAccent()
    return <Player lime={lime} flipAccent={flipAccent} />
}

/** The whole cut's sound, rendered faster than real time, as a 16-bit stereo WAV in base64. */
async function renderSound() {
    const rate = 48000, lead = 0.0
    const ctx = new OfflineAudioContext(2, Math.ceil((BEATS + TAIL) * BEAT * rate), rate)
    const live = ctx as unknown as AudioContext
    const [interviewer, oh, you, track] = await Promise.all([
        loadClip(live, "/animatic/bridge-empty.mp3"),
        loadClip(live, PERSON("crash")),
        loadClip(live, PERSON("check")),
        MUSIC >= 4 ? loadClip(live, "/animatic/track.mp3") : null,
    ])
    scheduleMusic(live, lead, 0, { interviewer, oh, you, track })
    const out = await ctx.startRendering()
    const n = out.length, l = out.getChannelData(0), r = out.getChannelData(1)
    const bytes = new Uint8Array(44 + n * 4), v = new DataView(bytes.buffer)
    const tag = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
    tag(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); tag(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true)
    v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); tag(36, "data"); v.setUint32(40, n * 4, true)
    for (let i = 0; i < n; i++) {
        v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i] ?? 0)) * 32767, true)
        v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i] ?? 0)) * 32767, true)
    }
    let text = ""
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return btoa(text)
}

// The same cut placed inside a page (the landing page, as a try-out): it fills its box's width,
// rests on a still, and has one play button in place of the editing controls. The "clip to film"
// notes are left out. `playButton` lets the page press play from elsewhere.
const POSTER = 16
export function LaunchVideo({ playButton, onPlaying }: { playButton?: MutableRefObject<HTMLButtonElement | null>; onPlaying?: (playing: boolean) => void }) {
    return <Player embed playButton={playButton} onPlaying={onPlaying} />
}

function Player({ embed = false, lime = true, flipAccent, playButton, onPlaying }: { embed?: boolean; lime?: boolean; flipAccent?: () => void; playButton?: MutableRefObject<HTMLButtonElement | null>; onPlaying?: (playing: boolean) => void }) {
    const box = useRef<HTMLDivElement | null>(null)
    // "/animatic-3?beat=22" opens on a still of that beat, to look at one shot without playing
    const [beat, setBeat] = useState<number | null>(() => {
        const at = new URLSearchParams(location.search).get("beat")
        return at === null || Number.isNaN(Number(at)) ? null : Number(at)
    })
    const [playing, setPlaying] = useState(false)
    useEffect(() => {
        onPlaying?.(playing)
    }, [playing, onPlaying])
    const [scale, setScale] = useState(0.5)
    const audio = useRef<AudioContext | null>(null)
    const raf = useRef(0)

    useEffect(() => {
        if (embed) {
            const el = box.current
            if (!el) return
            const ro = new ResizeObserver(() => setScale(el.clientWidth / 1920))
            ro.observe(el)
            return () => ro.disconnect()
        }
        // in full screen the transport bar is hidden, so the picture gets the whole height
        const fit = () => setScale(TALL ? 1080 / 1920 : EXPORT ? 1 : Math.min(window.innerWidth / 1920, (window.innerHeight - (document.fullscreenElement ? 0 : 76)) / 1080))
        fit()
        window.addEventListener("resize", fit)
        document.addEventListener("fullscreenchange", fit)
        return () => {
            window.removeEventListener("resize", fit)
            document.removeEventListener("fullscreenchange", fit)
        }
    }, [embed])

    const stop = useCallback(() => {
        cancelAnimationFrame(raf.current)
        void audio.current?.close()
        audio.current = null
        setPlaying(false)
    }, [])

    const play = useCallback(async (from = 0) => {
        stop()
        if (EXPORT) {
            // no sound: the export script moves the page's clock on by one frame at a time
            const start = performance.now()
            setPlaying(true)
            const tick = () => {
                const b = from + (performance.now() - start) / 1000 / BEAT
                setBeat(Math.min(BEATS + TAIL - 0.01, Math.max(from, b)))
                raf.current = requestAnimationFrame(tick)
            }
            tick()
            return
        }
        const ctx = new AudioContext()
        audio.current = ctx
        const [interviewer, oh, you, track] = await Promise.all([
            loadClip(ctx, "/animatic/bridge-empty.mp3"),
            loadClip(ctx, PERSON("crash")),
            loadClip(ctx, PERSON("check")),
            MUSIC >= 4 ? loadClip(ctx, "/animatic/track.mp3") : null,
        ])
        // stopped, or started again, while the clips were loading
        if (audio.current !== ctx) return
        const t0 = ctx.currentTime + 0.12
        scheduleMusic(ctx, t0, from, { interviewer, oh, you, track })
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
        if (!EXPORT) return
        const w = window as unknown as { a3?: { play: () => void; renderSound: () => Promise<string>; seconds: number } }
        w.a3 = { play: () => void play(0), renderSound, seconds: (BEATS + TAIL) * BEAT }
    }, [play])

    useEffect(() => {
        // inside a page the space bar scrolls, so it is left alone
        if (embed) return stop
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
    }, [play, stop, embed])

    const at = beat ?? (embed ? POSTER : null)
    const f = at === null ? null : frameAt(Math.min(at, BEATS + TAIL - 0.01))
    const secs = (beat ?? 0) * BEAT
    // a screen that is off waits where it will next be seen, so it is in place when cut to
    const on = (screen: Frame["screen"], waiting: Cam) => (f?.screen === screen && f.cam ? f.cam : waiting)
    const roomCam = on("room", f ? THE_LINE : WIDE)
    // close shots crop the bar's own chip, so it is drawn over the picture; wide shots show the bar's
    const pill = f?.screen === "room" && at !== null && at >= shift(12) && (f.cam?.zoom ?? 1) > 1
    return (
        <div className={"a3" + (embed ? " a3-embed" : "")} ref={box}>
            <style>{CSS}</style>
            {TALL && <div className="a3-tall top"><span><img src="/logo.png" alt="" width="56" height="56" />Bridge</span><h2>Practice coding interviews <i>out loud.</i></h2></div>}
            {TALL && <div className="a3-tall foot"><h2>Free. No sign-in.</h2><em>bridge-jobs.com</em></div>}
            <div className="a3-fit" style={{ width: 1920 * scale, height: 1080 * scale }}>
                <div className={"a3-stage" + (f?.dark ? " dark" : "")} style={{ transform: `scale(${scale})` }}>
                    <div className={"a3-screen" + (f?.dim ? " dim" : "")} style={{ ...camera(roomCam), visibility: f?.screen === "room" ? "visible" : "hidden" }}>
                        <Room {...(f?.room ?? ROOM)} noChip={pill} />
                    </div>
                    {/* mounted only for the end card: the shader stays black if it was mounted while hidden */}
                    {f?.screen === "end" && <div className={"a3-smoke" + (f.smoke ? " on" : "")}><Shader mode={2} /></div>}
                    {/* the room's own call chip, large, in every close shot: its bars move while the interviewer speaks, and its bubble hangs from it, so nothing else has to say who is talking */}
                    {pill && <div className={"a3-mark" + (f?.bubble ? " on" : "")}><img src="/logo.png" alt="" width="36" height="36" />Interviewer on the call<span><i /><i /><i /><i /></span></div>}
                    {f?.words && <div className={"a3-words" + (f.screen === "type" || f.big ? " full" : "")}>{f.words}</div>}
                    {f?.bubble && <div className="a3-bubble"><p>{f.bubble}</p></div>}
                    {f?.tile && !embed && YOU === "clip" && <div className="a3-tile"><b>You, on camera</b><span>{f.tile}</span><i>Clip to film</i></div>}
                    {f?.label && f.screen === "type" && <span className={"a3-label" + (f.dark ? "" : " ink")} key={f.label}>{f.label}</span>}
                    {/* the person answers in a bubble as large as Bridge's, from the opposite corner, so that with the sound off it still reads as two people talking */}
                    {f?.label === "You" && f.screen === "room" && f.sub ? <div className="a3-bubble you" key={f.sub}><b>You</b><p>{f.sub}</p></div> : null}
                    {f?.label && f.label !== "You" && f.screen === "room" && f.sub ? <p className={"a3-sub" + (f.label === "Bridge" ? " bridge" : "")} key={f.label + (f.sub ?? "")}><b>{f.label}</b>{f.sub}</p> : null}
                    {!f && (
                        <div className="a3-words full">
                            <h1 className="a3-huge">Press play. <span className="dim">Sound on.</span></h1>
                        </div>
                    )}
                </div>
            </div>
            {embed && (
                <button type="button" ref={playButton} className="a3-go" onClick={() => (playing ? stop() : void play(0))} aria-label={playing ? "Stop the video" : "Play the 21-second video, with sound"}>
                    {!playing && <span>{beat === null ? "Play" : "Play again"} · 21 seconds · sound on</span>}
                </button>
            )}
            {!embed && !EXPORT && <div className="a3-transport">
                <button type="button" className="a3-play" onClick={() => (playing ? stop() : void play(0))}>{playing ? "Stop" : "Play"}</button>
                <div className="a3-bars" style={{ gridTemplateColumns: `repeat(${BARS.length},minmax(0,1fr))` }}>
                    {BARS.map((name, i) => (
                        <button type="button" key={i} className={beat !== null && Math.floor(beat / 4) === i ? "on" : ""} onClick={() => void play(i * 4)} title={"Play from bar " + (i + 1) + ": " + name}>
                            <b>{i + 1}</b>
                            {name}
                        </button>
                    ))}
                    <i style={{ left: Math.min(100, ((beat ?? 0) / BEATS) * 100) + "%" }} />
                </div>
                <span className="a3-music">{MUSIC_CHOICES.map(([n, name], i) => <a key={n} href={withParam("music", n)} className={MUSIC === n ? "on" : ""} title={name}>{i + 1}</a>)}</span>
                <span className="a3-music" title="The person's voice">{VOICES.map((name, n) => <a key={name} href={withParam("voice", n)} className={VOICE === n ? "on" : ""} title={n ? "A woman's voice: " + name : "The first voice, a man"}>{name}</a>)}</span>
                <span className="a3-music a3-you" title="The person in the exchange">{YOU_CHOICES.map(([v, name]) => <a key={v} href={withParam("you", v)} className={YOU === v ? "on" : ""} title={name}>{v === "clip" ? "Clip" : "No clip"}</a>)}</span>
                <button type="button" className="a3-full" title="Full screen. Space plays and stops, Esc leaves" onClick={() => void document.documentElement.requestFullscreen()}>Full</button>
                <button type="button" className="a3-full" title="Try-out: switch between the lime and the indigo accent" onClick={flipAccent}>{lime ? "Lime" : "Indigo"}</button>
                <span className="a3-time">{secs.toFixed(1)}s</span>
            </div>}
        </div>
    )
}

const CSS = `
.a3{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0d0d0c;font-family:"DM Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.a3-fit{position:relative;flex:none;overflow:hidden}
.a3-stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;overflow:hidden;isolation:isolate;background:#fcfcfa;color:#21201c}
.a3-stage.dark{background:#161614;color:#fff}
.a3-screen{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;transition:transform 260ms cubic-bezier(.2,.85,.25,1),opacity 200ms}
.a3-screen.dim{opacity:.22}
.a3-screen .bw-k{color:#8b5cf6}.a3-screen .bw-f{color:#0f766e}.a3-screen .bw-c{color:#a3a8b3}
.a3-smoke{position:absolute;inset:0;z-index:-1;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 48%);mask-image:linear-gradient(to bottom,transparent 0,#000 48%);opacity:0;transition:opacity .28s ease-out}
.a3-smoke.on{opacity:1}
.a3-smoke canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
@keyframes a3-fade{from{opacity:0}to{opacity:1}}
.a3-words{position:absolute;inset:0}
.a3-words.full{display:flex;align-items:center;padding:0 110px}
.a3 h1{margin:0;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;letter-spacing:-.025em;line-height:1.02}
.a3-huge{font-size:168px;max-width:1640px}
.a3-does{position:absolute;left:96px;bottom:96px;margin:0;padding:22px 40px 26px;border-radius:22px;background:#4f46e5;color:#fff;font-size:150px;line-height:1;letter-spacing:-.03em;font-weight:500;white-space:nowrap}
.a3-caption{position:absolute;left:96px;bottom:92px;font-size:150px}
.a3 .dim,.a3-word.dim{color:rgba(33,32,28,.45)}
.a3-stage.dark .dim,.a3-stage.dark .a3-word.dim{color:rgba(255,255,255,.5)}
.a3-word{display:inline-block;white-space:pre;opacity:0}
.a3-word.on{opacity:1;animation:a3-pop .16s cubic-bezier(.2,.7,.2,1) both}
@keyframes a3-pop{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.a3-label{position:absolute;left:110px;top:96px;color:rgba(255,255,255,.6);font-family:"Geist Mono","JetBrains Mono",monospace;font-size:24px;letter-spacing:1.6px;text-transform:uppercase}
.a3-label.ink{color:rgba(33,32,28,.55)}
.a3-sub.bridge{background:#4f46e5}
.a3-sub.bridge b{color:rgba(255,255,255,.75)}
.a3-mark{position:absolute;right:56px;top:36px;display:flex;align-items:center;gap:16px;height:74px;padding:0 30px 0 22px;border-radius:999px;background:#4f46e5;color:#fff;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:26px;letter-spacing:1.4px;text-transform:uppercase;white-space:nowrap;box-shadow:0 10px 30px rgba(33,32,28,.14)}
.a3-mark img{filter:invert(1)}
.a3-mark span{display:flex;align-items:center;gap:4px;height:26px;margin-left:4px}
.a3-mark i{width:4px;height:100%;border-radius:2px;background:currentColor;transform:scaleY(.2);opacity:.45}
.a3-mark.on i{opacity:1;animation:a3-liveb 700ms ease-in-out infinite}
.a3-mark.on i:nth-child(2){animation-delay:-420ms}
.a3-mark.on i:nth-child(3){animation-delay:-180ms}
.a3-mark.on i:nth-child(4){animation-delay:-560ms}
.lime .a3-mark{background:#fff;color:#21201c;border:1px solid rgba(33,32,28,.14)}
.lime .a3-mark img{filter:none}
.a3-live{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:inherit;background:#fcfcfa;font-family:"DM Sans",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.a3-live.a3-live h2{font-size:26px;line-height:1.1;letter-spacing:-.015em}
.a3-live.a3-live h2.font-sans{font-family:"DM Sans",system-ui,sans-serif;font-size:14px;font-weight:600;letter-spacing:0;line-height:1.4}
.a3-livefit{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0;overflow:hidden}
.a3-liveview .a3-livefit{overflow:visible;transition:transform .6s cubic-bezier(.3,.1,.2,1)}
.a3-livecam{width:${W}px;height:${H}px;transform-origin:0 0;will-change:transform}
.a3-liveask{position:absolute;right:150px;top:230px;max-width:600px;padding:24px 32px 28px;border-radius:24px 24px 24px 6px;background:#dff23c;color:#21201c;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;font-size:52px;line-height:1.08;letter-spacing:-.02em;box-shadow:0 30px 80px rgba(33,32,28,.28);opacity:0;transform:translateY(18px) scale(.96);transform-origin:0 100%;transition:opacity 260ms,transform 420ms cubic-bezier(.2,.9,.25,1.2)}
.a3-liveask.on{opacity:1;transform:none}
.a3-liveask b{display:block;margin-bottom:8px;font:500 13px "Geist Mono","JetBrains Mono",monospace;letter-spacing:.6px;text-transform:uppercase;color:rgba(33,32,28,.6)}
.a3-liveask span{display:flex;align-items:center;gap:4px;height:26px;margin-top:16px}
.a3-liveask i{width:4px;height:100%;border-radius:2px;background:#21201c;transform:scaleY(.25);animation:a3-liveb 900ms ease-in-out infinite}
@keyframes a3-liveb{50%{transform:scaleY(1)}}
.a3-caret{display:inline-block;width:.55em;height:1.05em;margin-left:1px;vertical-align:-.15em;background:#4f46e5}
.a3-does.plain{background:#21201c;font-size:104px}
.a3-bubble{position:absolute;right:56px;top:128px;max-width:1000px;padding:26px 40px 34px;border-radius:40px 10px 40px 40px;background:#4f46e5;color:#fff;box-shadow:0 30px 80px rgba(79,70,229,.3);animation:a3-pop .18s cubic-bezier(.2,.7,.2,1) both}
.a3-bubble b{display:block;margin-bottom:8px;font-family:"Geist Mono","JetBrains Mono",monospace;font-weight:400;font-size:20px;letter-spacing:1.6px;text-transform:uppercase;color:rgba(255,255,255,.7)}
.a3-bubble p{margin:0;font-size:84px;line-height:1.04;letter-spacing:-.03em;font-weight:500}
.a3-music{display:flex;gap:4px;flex:none}
.a3-music a{width:28px;height:28px;display:grid;place-items:center;border-radius:6px;background:rgba(255,255,255,.08);color:rgba(255,255,255,.6);font:12px "Geist Mono",monospace;text-decoration:none}
.a3-music a.on{background:#4f46e5;color:#fff}
.a3-you a{width:auto;padding:0 9px}
.a3-bubble.you{right:auto;top:auto;left:56px;bottom:56px;border-radius:40px 40px 40px 10px;background:#21201c;color:#fff;box-shadow:0 30px 80px rgba(33,32,28,.3)}
.a3-bubble.you b{color:rgba(255,255,255,.6)}
.a3-tall{position:absolute;left:70px;right:70px;color:#fff;font-family:"DM Sans",system-ui,sans-serif}
.a3-tall.top{top:290px}
.a3-tall.foot{top:1320px}
.a3-tall span{display:flex;align-items:center;gap:16px;margin-bottom:28px;font-size:44px;font-weight:500}
.a3-tall span img{filter:invert(1)}
.a3-tall h2{margin:0;font-size:92px;line-height:1.02;letter-spacing:-.035em;font-weight:500}
.a3-tall h2 i{font-style:normal;color:rgba(255,255,255,.5)}
.a3-tall.foot h2{font-size:72px}
.a3-tall em{display:block;margin-top:18px;font-style:normal;font-size:72px;letter-spacing:-.03em;font-weight:500;color:#dff23c}
.a3-tile{position:absolute;right:56px;bottom:56px;width:430px;height:300px;border-radius:26px;background:#21201c;color:#fff;display:flex;flex-direction:column;justify-content:flex-end;gap:10px;padding:26px 28px;box-shadow:0 30px 80px rgba(0,0,0,.28);outline:3px dashed rgba(255,255,255,.35);outline-offset:-14px}
.a3-tile b{font-family:"Geist Mono","JetBrains Mono",monospace;font-weight:400;font-size:20px;letter-spacing:1.6px;text-transform:uppercase;color:rgba(255,255,255,.6)}
.a3-tile span{font-size:34px;line-height:1.15}
.a3-tile i{position:absolute;left:28px;top:26px;font-style:normal;font-family:"Geist Mono",monospace;font-size:18px;letter-spacing:1.4px;text-transform:uppercase;color:#e6b566}
.a3-sub{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);margin:0;padding:18px 34px;border-radius:18px;background:rgba(22,22,20,.92);color:#fff;font-size:44px;line-height:1.15;white-space:nowrap;display:flex;align-items:baseline;gap:22px}
.a3-sub b{font-family:"Geist Mono","JetBrains Mono",monospace;font-weight:400;font-size:22px;letter-spacing:1.6px;text-transform:uppercase;color:rgba(255,255,255,.55)}
.a3-after{display:flex;flex-direction:column;gap:120px;width:100%}
.a3-after .a3-huge{font-size:132px}
.a3-bars6{display:flex;align-items:flex-end;gap:44px;height:430px;padding-bottom:50px}
.a3-bars6 .bar{position:relative;width:170px;border-radius:18px 18px 4px 4px;background:#21201c;transform:scaleY(0);transform-origin:50% 100%;transition:transform 240ms cubic-bezier(.2,.9,.25,1.15),background 160ms}
.a3-bars6 .bar.up{transform:none}
.a3-bars6 .bar.fix{background:#4f46e5;animation:a3-nudge .32s cubic-bezier(.2,.7,.2,1)}
.a3-bars6 .bar span{white-space:nowrap;position:absolute;left:50%;top:calc(100% + 16px);transform:translateX(-50%);font-family:"Geist Mono","JetBrains Mono",monospace;font-size:26px;letter-spacing:1.6px;text-transform:uppercase;color:#4f46e5;opacity:0;transition:opacity 160ms}
.a3-bars6 .bar.fix span{opacity:1}
@keyframes a3-nudge{0%{transform:scaleY(1)}40%{transform:scaleY(1.14)}100%{transform:scaleY(1)}}
.a3-circle{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#4f46e5;stroke-width:9;stroke-linecap:round}
.a3-circle ellipse{stroke-dasharray:1;stroke-dashoffset:1;animation:a3-draw .38s cubic-bezier(.3,.7,.2,1) forwards}
@keyframes a3-draw{to{stroke-dashoffset:0}}
.a3-ticks{display:flex;gap:56px;padding-bottom:50px}
.a3-ticks .tick{position:relative;width:190px;height:190px;border-radius:50%;background:#21201c;display:grid;place-items:center;transform:scale(0);transition:transform 220ms cubic-bezier(.2,.9,.25,1.3),background 160ms}
.a3-ticks .tick.up{transform:none}
.a3-ticks .tick svg{width:110px;height:110px;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.a3-ticks .tick.miss{background:#d8d7d1}
.a3-ticks .tick.fix{background:#4f46e5;animation:a3-bump .32s cubic-bezier(.2,.7,.2,1)}
.a3-ticks .tick span{white-space:nowrap;position:absolute;left:50%;top:calc(100% + 18px);transform:translateX(-50%);font-family:"Geist Mono","JetBrains Mono",monospace;font-size:26px;letter-spacing:1.6px;text-transform:uppercase;color:#4f46e5;opacity:0;transition:opacity 160ms}
.a3-ticks .tick.fix span{opacity:1}
@keyframes a3-bump{0%{transform:scale(1)}40%{transform:scale(1.16)}100%{transform:scale(1)}}
.a3-end{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:52px;padding:0 110px}
.a3-end h1{color:#fff}
.a3-foot{display:flex;flex-direction:column;gap:44px;opacity:0}
.a3-foot.on{opacity:1;animation:a3-pop .2s cubic-bezier(.2,.7,.2,1) backwards}
.a3-sign{display:flex;align-items:center;gap:22px;font-size:46px;color:#fff}
.a3-offers{display:flex;align-items:center;gap:56px}
.a3-offers span{font-family:"Geist Mono",monospace;font-size:24px;letter-spacing:1.4px;text-transform:uppercase;color:rgba(255,255,255,.5)}
.a3-offers img{display:block;width:auto;filter:brightness(0) invert(1);opacity:.8}
.a3-crash{animation:a3-shake .28s linear}
@keyframes a3-shake{0%,100%{transform:none}20%{transform:translateX(-5px)}45%{transform:translateX(5px)}70%{transform:translateX(-3px)}}
.a3-sign img{filter:invert(1)}
.a3-sign em{font-style:normal;margin-left:40px;font-family:"Geist Mono",monospace;font-size:26px;letter-spacing:1.4px;text-transform:uppercase;color:rgba(255,255,255,.6)}
.a3-sign em.url{color:#e6b566}

.a3-transport{position:relative;flex:none;display:flex;align-items:center;gap:16px;width:100%;height:76px;padding:0 20px;color:#fff;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:11px;letter-spacing:.5px;text-transform:uppercase}
.a3-full{flex:none;height:28px;padding:0 10px;border:0;border-radius:6px;background:rgba(255,255,255,.08);color:rgba(255,255,255,.7);font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}
:fullscreen .a3-transport{display:none}
.a3.a3-embed{position:relative;inset:auto;display:block;width:100%;background:none;border-radius:20px;overflow:hidden;border:1px solid rgba(33,32,28,.14);box-shadow:0 30px 80px rgba(33,32,28,.16)}
.a3-go{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:0 0 4%;border:0;background:none;cursor:pointer}
.a3-go span{padding:12px 20px;border-radius:999px;border:1px solid #21201c;background:#dff23c;color:#21201c;font:13px "Geist Mono","JetBrains Mono",monospace;letter-spacing:.5px;text-transform:uppercase;box-shadow:0 10px 30px rgba(33,32,28,.25)}
.a3-go:focus-visible{outline:3px solid #21201c;outline-offset:-6px}
/* Acid lime try-out: see accent.ts. Lime is only ever a fill with ink text on it. */
.lime .a3-does{background:#dff23c;color:#21201c}
.lime .a3-does.plain{background:#21201c;color:#fff}
.lime .a3-sub.bridge{background:#dff23c;color:#21201c}
.lime .a3-sub.bridge b{color:rgba(33,32,28,.6)}
.lime .a3-caret{background:#21201c}
.lime .a3-bubble{background:#dff23c;color:#21201c;box-shadow:0 30px 80px rgba(33,32,28,.22)}
.lime .a3-bubble b{color:rgba(33,32,28,.6)}
.lime .a3-bubble.you{background:#21201c;color:#fff;box-shadow:0 30px 80px rgba(33,32,28,.3)}
.lime .a3-bubble.you b{color:rgba(255,255,255,.6)}
.lime .a3-music a.on{background:#dff23c;color:#21201c}
.lime .a3-tile i{color:#dff23c}
.lime .a3-bars6 .bar.fix{background:#dff23c;box-shadow:inset 0 0 0 4px #21201c}
.lime .a3-bars6 .bar span,.lime .a3-ticks .tick span{color:#21201c}
.lime .a3-circle{stroke:#dff23c;stroke-width:20;mix-blend-mode:multiply}
.lime .a3-ticks .tick.fix{background:#dff23c}
.lime .a3-ticks .tick.fix svg{stroke:#21201c}
.lime .a3-sign em.url{color:#dff23c}
.lime .a3-lime{background:#dff23c;color:#21201c;padding:4px 10px;border-radius:999px}
.lime .a3-board-on{border-color:#21201c;box-shadow:0 0 0 4px #dff23c}
.lime .a3-hl{background:#dff23c;box-shadow:none}
.lime pre.a3-hl{color:#21201c}
.a3-play{flex:none;width:84px;height:36px;border:0;border-radius:999px;background:#fff;color:#21201c;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}
.a3-bars{position:relative;flex:1;display:grid;grid-template-columns:repeat(15,minmax(0,1fr));gap:2px;min-width:0}
.a3-bars button{display:flex;flex-direction:column;gap:3px;min-width:0;padding:7px 6px;border:0;border-top:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:rgba(255,255,255,.6);font:inherit;font-size:9px;letter-spacing:inherit;text-transform:inherit;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden}
.a3-bars button b{font-weight:400;color:rgba(255,255,255,.4)}
.a3-bars button.on{border-top-color:#fff;color:#fff;background:rgba(255,255,255,.12)}
.a3-bars>i{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:#8177ed;pointer-events:none}
.a3-time{flex:none;width:54px;text-align:right;font-variant-numeric:tabular-nums}
`
