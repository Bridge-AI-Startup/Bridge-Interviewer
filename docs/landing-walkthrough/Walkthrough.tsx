// Interactive walkthrough of one interview, for the landing page.
// Self-contained: paste into Framer as a code component. No imports besides React.
// The visitor picks what to say, fixes the bug on line 7, runs the tests, and
// gets a report that quotes what they actually did.
import * as React from "react"

const { useState, useEffect, useRef } = React

type Choice = "a" | "b"

const SAY: Record<Choice, string> = {
    a: "Sort by start time, then merge in one pass.",
    b: "Compare every slot against every other one.",
}

const CODE = [
    "def merge_slots(slots):",
    "    slots.sort()",
    "    merged = [slots[0]]",
    "    for start, end in slots[1:]:",
    "        last = merged[-1]",
    "        # does it overlap the last one?",
    "        if start < last[1]:",
    "            last[1] = max(last[1], end)",
    "        else:",
    "            merged.append([start, end])",
    "    return merged",
]

const TESTS = ["overlap", "touching", "sorted"]

const reduced = () =>
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* ---------- small pieces ---------- */

function Typed({ text, onDone }: { text: string; onDone?: () => void }) {
    const [n, setN] = useState(reduced() ? text.length : 0)
    const done = useRef(onDone)
    done.current = onDone
    useEffect(() => {
        if (n >= text.length) {
            done.current && done.current()
            return
        }
        const t = setTimeout(() => setN(n + 2), 22)
        return () => clearTimeout(t)
    }, [n, text])
    return <>{text.slice(0, n)}</>
}

function Line({
    who,
    t,
    text,
    live,
    onDone,
}: {
    who: "Interviewer" | "You"
    t: string
    text: string
    live?: boolean
    onDone?: () => void
}) {
    return (
        <div className={"bw-line" + (who === "You" ? " bw-you" : "")}>
            <div className="bw-who">
                <span>{who}</span>
                <span className="bw-t">{t}</span>
            </div>
            <div className="bw-said">
                {who === "Interviewer" && (
                    <span className={"bw-wave" + (live ? " on" : "")} aria-hidden>
                        <i />
                        <i />
                        <i />
                        <i />
                    </span>
                )}
                {live ? <Typed text={text} onDone={onDone} /> : text}
            </div>
        </div>
    )
}

function Turn({ children }: { children: React.ReactNode }) {
    return (
        <span className="bw-turn">
            <i />
            {children}
        </span>
    )
}

const KW = /(#.*$)|\b(def|for|in|if|else|return)\b|\b(\d+)\b|\b(max|append|sort)\b/g

function hl(s: string) {
    const out: React.ReactNode[] = []
    let last = 0
    let m: RegExpExecArray | null
    KW.lastIndex = 0
    while ((m = KW.exec(s))) {
        if (m.index > last) out.push(s.slice(last, m.index))
        const cls = m[1] ? "bw-c" : m[2] ? "bw-k" : m[3] ? "bw-n" : "bw-f"
        out.push(
            <span key={m.index} className={cls}>
                {m[0]}
            </span>
        )
        last = m.index + m[0].length
    }
    if (last < s.length) out.push(s.slice(last))
    return out
}

/* ---------- step 1: talk ---------- */

function Talk({
    choice,
    onChoose,
    onNext,
    setClock,
}: {
    choice: Choice | null
    onChoose: (c: Choice) => void
    onNext: () => void
    setClock: (s: string) => void
}) {
    // 0 question typing, 1 waiting for a pick, 2 you, 3 interviewer, 4 you again, 5 done
    const [p, setP] = useState(0)
    const reply =
        choice === "b"
            ? "That works, but it is n squared. Would sorting them first help?"
            : "Sounds right. What does the sort cost you?"
    const follow =
        choice === "b"
            ? "Yes. Sorted by start, I only need to look at the last one."
            : "n log n for the sort, then one pass over the list."

    return (
        <div className="bw-body bw-talk">
            <div className="bw-problem">
                <div className="bw-label">The problem</div>
                <p>
                    Given a list of time slots, merge the ones that overlap and
                    return what is left.
                </p>
                <code>
                    [[1,3],[2,6],[8,10]] <span>→</span> [[1,6],[8,10]]
                </code>
            </div>
            <div className="bw-convo">
                <Line
                    who="Interviewer"
                    t="02:10"
                    text="Before you write anything, how would you approach this?"
                    live={p === 0}
                    onDone={() => setP(1)}
                />
                {p === 1 && (
                    <div className="bw-pick">
                        <div className="bw-pickhead">
                            <span className="bw-label">You say</span>
                            <Turn>Your turn</Turn>
                        </div>
                        {(["a", "b"] as Choice[]).map((c) => (
                            <button
                                key={c}
                                className="bw-opt"
                                onClick={() => {
                                    onChoose(c)
                                    setClock("02:31")
                                    setP(2)
                                }}
                            >
                                “{SAY[c]}”
                            </button>
                        ))}
                    </div>
                )}
                {p >= 2 && choice && (
                    <Line who="You" t="02:31" text={SAY[choice]} live={p === 2} onDone={() => setP(3)} />
                )}
                {p >= 3 && (
                    <Line who="Interviewer" t="02:40" text={reply} live={p === 3} onDone={() => setP(4)} />
                )}
                {p >= 4 && <Line who="You" t="02:52" text={follow} live={p === 4} onDone={() => setP(5)} />}
            </div>
            <div className="bw-foot">
                <span className="bw-note">
                    {p < 5 ? "It talks first, like a real interviewer does." : "Now write it."}
                </span>
                {p === 5 && (
                    <button className="bw-btn" onClick={onNext}>
                        Start coding
                    </button>
                )}
            </div>
        </div>
    )
}

/* ---------- step 2: code ---------- */

function Code({
    onRanEarly,
    onNext,
    setClock,
}: {
    onRanEarly: () => void
    onNext: () => void
    setClock: (s: string) => void
}) {
    const [shown, setShown] = useState(reduced() ? CODE.length : 0)
    // 0 typing, 1 interviewer asks, 2 waiting for the fix, 3 you explain, 4 fixed
    const [p, setP] = useState(0)
    const [fixed, setFixed] = useState(false)
    // null idle, number = how many tests have reported so far
    const [ran, setRan] = useState<number | null>(null)
    const [ranFixed, setRanFixed] = useState(false)

    useEffect(() => {
        if (shown >= CODE.length) {
            if (p === 0) {
                setClock("12:44")
                setP(1)
            }
            return
        }
        const t = setTimeout(() => setShown(shown + 1), 170)
        return () => clearTimeout(t)
    }, [shown])

    useEffect(() => {
        if (ran === null || ran >= TESTS.length) return
        const t = setTimeout(() => setRan(ran + 1), 380)
        return () => clearTimeout(t)
    }, [ran])

    const running = ran !== null && ran < TESTS.length
    const finished = ran === TESTS.length
    const passedAll = finished && ranFixed

    const run = () => {
        if (!fixed) onRanEarly()
        setRanFixed(fixed)
        setRan(0)
        setClock(fixed ? "19:40" : "12:51")
    }
    const fix = () => {
        setFixed(true)
        setRan(null)
        setClock("12:58")
        setP(3)
    }

    return (
        <div className="bw-body bw-code">
            <div className="bw-editor">
                {CODE.map((l, i) => {
                    const hot = i === 6 && p >= 1
                    return (
                        <div
                            key={i}
                            className={
                                "bw-ln" + (i < shown ? " in" : "") + (hot ? (fixed ? " ok" : " hot") : "")
                            }
                        >
                            <span className="bw-no">{i + 1}</span>
                            {i === 6 ? (
                                <span className="bw-src">
                                    {hl("        if start ")}
                                    {p >= 2 && !fixed ? (
                                        <button className="bw-op" onClick={fix} aria-label="Change < to <=">
                                            {"<"}
                                        </button>
                                    ) : (
                                        <span className={fixed ? "bw-fixed" : ""}>{fixed ? "<=" : "<"}</span>
                                    )}
                                    {hl(" last[1]:")}
                                    {p === 2 && !fixed && <Turn>Click the &lt; to fix it</Turn>}
                                </span>
                            ) : (
                                <span className="bw-src">{hl(l)}</span>
                            )}
                        </div>
                    )
                })}
            </div>
            <div className="bw-caption">
                {p === 0 && <span className="bw-note">You are writing the solution…</span>}
                {(p === 1 || p === 2) && (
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
                        text="They touch, so they should merge. It needs to be less than or equal."
                        live={p === 3}
                        onDone={() => setP(4)}
                    />
                )}
            </div>
            <div className="bw-tests">
                <span className="bw-label">Tests</span>
                <div className={"bw-testlist" + (passedAll ? " dots" : "")}>
                    {TESTS.map((name, i) => {
                        const reported = ran !== null && i < ran
                        const fail = reported && !ranFixed && i === 1
                        return (
                            <span key={name} className={"bw-test" + (reported ? (fail ? " fail" : " pass") : "")}>
                                <i />
                                {name}
                            </span>
                        )
                    })}
                </div>
                {finished && (
                    <span className={"bw-result" + (passedAll ? " pass" : " fail")}>
                        {passedAll ? "3 of 3 passed" : "2 of 3 passed"}
                    </span>
                )}
                {passedAll ? (
                    <button className="bw-btn" onClick={onNext}>
                        End interview
                    </button>
                ) : (
                    <button className="bw-btn ghost" onClick={run} disabled={running || p < 2}>
                        {running ? "Running" : "Run tests"}
                        {p === 4 && !running && <Turn>&nbsp;</Turn>}
                    </button>
                )}
            </div>
        </div>
    )
}

/* ---------- step 3: report ---------- */

function Report({
    choice,
    ranEarly,
    startHref,
    onRestart,
}: {
    choice: Choice
    ranEarly: boolean
    startHref: string
    onRestart: () => void
}) {
    const rows = [
        choice === "a"
            ? {
                  area: "Communication",
                  score: 4,
                  note: "Gave the approach and what it costs before writing any code.",
                  t: "02:31",
                  quote: SAY.a,
              }
            : {
                  area: "Communication",
                  score: 3,
                  note: "Started with comparing every pair. Got to sorting after one prompt.",
                  t: "02:31",
                  quote: SAY.b,
              },
        ranEarly
            ? {
                  area: "Correctness",
                  score: 4,
                  note: "A failing test showed the bug with slots that touch. You read the failure and fixed line 7.",
                  t: "12:58",
                  quote: "They touch, so they should merge.",
              }
            : {
                  area: "Correctness",
                  score: 3,
                  note: "Missed slots that touch, like [1,3] and [3,5]. Fixed it as soon as it was asked about.",
                  t: "12:58",
                  quote: "They touch, so they should merge.",
              },
        ranEarly
            ? {
                  area: "Testing",
                  score: 4,
                  note: "Ran the tests before anyone said the code was done.",
                  t: "12:51",
                  quote: "Let me run it and see.",
              }
            : {
                  area: "Testing",
                  score: 3,
                  note: "Ran the tests once, at the end. Never tried a case of your own.",
                  t: "19:40",
                  quote: "Okay, running them now.",
              },
    ]
    return (
        <div className="bw-body bw-report">
            <div className="bw-rows">
                {rows.map((r, i) => (
                    <div key={r.area} className="bw-row" style={{ animationDelay: i * 140 + "ms" }}>
                        <div className="bw-rowhead">
                            <span className="bw-area">{r.area}</span>
                            <span className={"bw-score " + (r.score >= 4 ? "good" : "mid")}>{r.score}/5</span>
                        </div>
                        <p>{r.note}</p>
                        <div className="bw-cite">
                            <span>{r.t}</span> “{r.quote}”
                        </div>
                    </div>
                ))}
            </div>
            <div className="bw-foot">
                <span className="bw-note">
                    It quotes what you did.{" "}
                    <button className="bw-link" onClick={onRestart}>
                        Answer differently
                    </button>{" "}
                    and it changes.
                </span>
                <a className="bw-btn" href={startHref}>
                    Start an interview
                </a>
            </div>
        </div>
    )
}

/* ---------- the component ---------- */

const STEPS = [
    { tag: "Talk", title: "It asks before you code.", text: "You say your approach out loud and it answers back." },
    { tag: "Code", title: "It reads what you write.", text: "It sees every line as you type, and asks about the one that matters." },
    { tag: "Report", title: "It tells you what happened.", text: "Each point is tied to a minute and to what you said." },
]

export default function Walkthrough({
    backdrop = "https://framerusercontent.com/images/if0J6eRLya5VvqDzYm4XCds48.png?width=1200&height=904",
    startHref = "#",
    bare = false,
}: {
    backdrop?: string
    startHref?: string
    /** true: no backdrop panel, only the frosted frame (the page supplies the backdrop) */
    bare?: boolean
}) {
    const [step, setStep] = useState(0)
    const [run, setRun] = useState(0) // bumps to reset a step
    const [choice, setChoice] = useState<Choice | null>(null)
    const [ranEarly, setRanEarly] = useState(false)
    const [clock, setClock] = useState("02:10")
    const [reached, setReached] = useState(0)

    const go = (s: number) => {
        setStep(s)
        setRun((r) => r + 1)
        setReached((r) => Math.max(r, s))
        setClock(s === 0 ? "02:10" : s === 1 ? "08:20" : "21:05")
        if (s === 0) setChoice(null)
        if (s <= 1) setRanEarly(false)
    }

    return (
        <div className="bw-root">
            <style>{CSS}</style>
            <div className={bare ? "bw-bare" : "bw-panel"} style={bare ? undefined : { backgroundImage: `url(${backdrop}), ${FOG}` }}>
                <div className="bw-frame">
                    <div className="bw-steps">
                        {STEPS.map((s, i) => (
                            <button
                                key={s.tag}
                                className={"bw-step" + (i === step ? " on" : "") + (i < reached && i !== step ? " done" : "")}
                                onClick={() => go(i)}
                            >
                                <span className="bw-steptag">
                                    <i />
                                    {"0" + (i + 1)} {s.tag}
                                </span>
                                <span className="bw-steptitle">{s.title}</span>
                                <span className="bw-steptext">{s.text}</span>
                            </button>
                        ))}
                        <button className="bw-link bw-restart" onClick={() => go(0)}>
                            Start over
                        </button>
                    </div>
                    <div className="bw-room">
                        <div className="bw-bar">
                            <span className="bw-dot" />
                            <span className="bw-name">{step === 2 ? "Your report" : "Merge Slots"}</span>
                            <span className="bw-label">Medium · Python</span>
                            <span className="bw-clock">{clock}</span>
                        </div>
                        {step === 0 && (
                            <Talk
                                key={run}
                                choice={choice}
                                onChoose={setChoice}
                                onNext={() => go(1)}
                                setClock={setClock}
                            />
                        )}
                        {step === 1 && (
                            <Code key={run} onRanEarly={() => setRanEarly(true)} onNext={() => go(2)} setClock={setClock} />
                        )}
                        {step === 2 && (
                            <Report
                                key={run}
                                choice={choice || "a"}
                                ranEarly={ranEarly}
                                startHref={startHref}
                                onRestart={() => go(0)}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

const FOG =
    "radial-gradient(90% 70% at 12% 0%, rgba(120,140,152,.9), transparent 62%), radial-gradient(80% 90% at 100% 100%, rgba(196,216,216,.95), transparent 60%), linear-gradient(135deg, #8c9da8, #b4c8ca)"

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Geist+Mono:wght@400;500&family=JetBrains+Mono:wght@400;500;700&display=swap');

.bw-root{container-type:inline-size;width:100%;font-family:"DM Sans",system-ui,sans-serif;color:#21201c;-webkit-font-smoothing:antialiased}
.bw-root *{box-sizing:border-box}
.bw-root :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left}
.bw-root :where(p){margin:0}

.bw-panel{border-radius:32px;padding:56px;background:#9fb4b8 center/cover no-repeat}
.bw-frame{display:grid;grid-template-columns:270px 1fr;gap:14px;padding:14px;border-radius:24px;
  background:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.6);
  -webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.15),0 8px 40px rgba(0,0,0,.06),0 2px 12px rgba(0,0,0,.04)}

.bw-label{font-size:9px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#8a8a92}

/* steps */
.bw-steps{display:flex;flex-direction:column;padding:6px 6px 6px 10px}
.bw-step{display:flex;flex-direction:column;gap:6px;padding:18px 8px 18px 0;border-bottom:1px solid rgba(0,0,0,.07);opacity:.5;transition:opacity .25s}
.bw-step:hover{opacity:.8}
.bw-step.on{opacity:1}
.bw-steptag{display:flex;align-items:center;gap:7px;font-family:"JetBrains Mono",monospace;font-size:10.5px;letter-spacing:.6px;text-transform:uppercase;color:#7a7a82}
.bw-steptag i{width:6px;height:6px;border-radius:50%;border:1px solid #a5a5ad}
.bw-step.on .bw-steptag{color:#4f46e5}
.bw-step.on .bw-steptag i{background:#4f46e5;border-color:#4f46e5}
.bw-step.done .bw-steptag i{background:#a5a5ad}
.bw-steptitle{font-size:16px;font-weight:600;letter-spacing:-.2px;line-height:1.25}
.bw-steptext{font-size:12.5px;line-height:1.45;color:#4a4a52;overflow:hidden;max-height:0;transition:max-height .3s}
.bw-step.on .bw-steptext{max-height:80px}
.bw-restart{margin-top:auto;padding:14px 0 6px;align-self:flex-start}
.bw-link{font-size:12px;color:#4a4a52;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(0,0,0,.25)}
.bw-link:hover{color:#21201c}

/* room */
.bw-room{background:rgba(255,255,255,.94);border:1px solid rgba(0,0,0,.06);border-radius:14px;box-shadow:0 1px 3px rgba(0,0,0,.04);display:flex;flex-direction:column;min-width:0;overflow:hidden}
.bw-bar{display:flex;align-items:center;gap:10px;height:44px;padding:0 16px;border-bottom:1px solid rgba(0,0,0,.07)}
.bw-dot{width:7px;height:7px;border-radius:50%;background:#4f46e5}
.bw-name{font-size:14px;font-weight:600;white-space:nowrap}
.bw-clock{margin-left:auto;font-family:"JetBrains Mono",monospace;font-size:11px;color:#9ca3af}
.bw-body{height:438px;display:flex;flex-direction:column;animation:bw-in .35s ease both}
@keyframes bw-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

.bw-foot{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:0 16px;border-top:1px solid rgba(0,0,0,.07)}
.bw-note{font-size:12.5px;color:#6b7280}
.bw-btn{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 13px!important;border-radius:999px;background:#21201c!important;color:#fff!important;
  font-family:"Geist Mono","JetBrains Mono",monospace!important;font-size:12px!important;letter-spacing:.4px;text-transform:uppercase;text-decoration:none;white-space:nowrap;animation:bw-in .3s ease both}
.bw-btn:hover{background:#000!important}
.bw-btn.ghost{background:transparent!important;color:#21201c!important;border:1px solid rgba(0,0,0,.18)!important;animation:none}
.bw-btn.ghost:hover{border-color:#21201c!important}
.bw-btn:disabled{opacity:.4;cursor:default}

.bw-turn{display:inline-flex;align-items:center;gap:6px;font-family:"JetBrains Mono",monospace;font-size:10px;letter-spacing:.5px;text-transform:uppercase;color:#4f46e5;white-space:nowrap}
.bw-turn i{width:6px;height:6px;border-radius:50%;background:#4f46e5;animation:bw-pulse 1.4s ease-out infinite}
@keyframes bw-pulse{0%{box-shadow:0 0 0 0 rgba(79,70,229,.45)}100%{box-shadow:0 0 0 8px rgba(79,70,229,0)}}

/* spoken lines */
.bw-line{display:grid;grid-template-columns:92px 1fr;gap:12px;align-items:baseline;animation:bw-in .3s ease both}
.bw-who{display:flex;flex-direction:column;gap:2px;font-size:9px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#818cf8}
.bw-you .bw-who{color:#8a8a92}
.bw-t{font-family:"JetBrains Mono",monospace;font-size:10.5px;font-weight:400;letter-spacing:0;color:#9ca3af}
.bw-said{font-size:15px;line-height:1.45;color:#1e293b}
.bw-you .bw-said{color:#4a4a52}
.bw-wave{display:inline-flex;align-items:center;gap:2px;height:12px;margin-right:8px;vertical-align:-1px}
.bw-wave i{width:2px;height:4px;border-radius:1px;background:#a5b4fc}
.bw-wave.on i{background:#4f46e5;animation:bw-wave .7s ease-in-out infinite}
.bw-wave.on i:nth-child(2){animation-delay:.12s}.bw-wave.on i:nth-child(3){animation-delay:.24s}.bw-wave.on i:nth-child(4){animation-delay:.36s}
@keyframes bw-wave{0%,100%{height:3px}50%{height:12px}}

/* talk */
.bw-problem{padding:16px;border-bottom:1px solid rgba(0,0,0,.07);display:flex;flex-direction:column;gap:6px}
.bw-problem p{font-size:14px;line-height:1.45;color:#1e293b}
.bw-problem code{font-family:"JetBrains Mono",monospace;font-size:11.5px;color:#64748b}
.bw-problem code span{color:#a5a5ad;padding:0 4px}
.bw-convo{padding:18px 16px;display:flex;flex-direction:column;gap:14px;overflow:hidden}
.bw-pick{margin-left:104px;display:flex;flex-direction:column;gap:8px;animation:bw-in .3s ease both}
.bw-pickhead{display:flex;align-items:center;justify-content:space-between}
.bw-opt{padding:11px 14px!important;border:1px solid rgba(0,0,0,.12)!important;border-radius:10px;font-size:14.5px!important;line-height:1.35;color:#1e293b!important;transition:border-color .15s,background .15s,transform .15s}
.bw-opt:hover{border-color:#4f46e5!important;background:rgba(79,70,229,.04)!important;transform:translateX(2px)}

/* code */
.bw-editor{padding:12px 0;font-family:"JetBrains Mono",monospace;font-size:12.5px;line-height:23px;color:#334155;flex:none}
.bw-ln{display:flex;padding:0 16px 0 0;opacity:0;white-space:pre}
.bw-ln.in{opacity:1;transition:opacity .2s}
.bw-ln.hot{background:rgba(79,70,229,.07);box-shadow:inset 2px 0 0 #4f46e5}
.bw-ln.ok{background:rgba(21,128,61,.07);box-shadow:inset 2px 0 0 #15803d}
.bw-no{width:40px;flex:none;text-align:right;padding-right:14px;color:#c4c7cf;user-select:none}
.bw-src{display:inline;white-space:pre}
.bw-src .bw-turn{margin-left:18px}
.bw-k{color:#8b5cf6}.bw-n{color:#3b82f6}.bw-f{color:#0f766e}.bw-c{color:#a3a8b3}
.bw-op{font-family:inherit!important;font-weight:700;line-height:19px;padding:0 6px!important;margin:0 -1px;border:1px solid #4f46e5!important;border-radius:5px;color:#4f46e5!important;background:#fff!important;animation:bw-pulse 1.4s ease-out infinite}
.bw-op:hover{background:#4f46e5!important;color:#fff!important}
.bw-fixed{color:#15803d;font-weight:700}
.bw-caption{flex:1;display:flex;align-items:center;padding:0 16px;border-top:1px solid rgba(0,0,0,.07);min-height:72px}
.bw-caption .bw-line{width:100%}
.bw-caption .bw-said{font-size:14.5px}
.bw-tests{display:flex;align-items:center;gap:14px;height:52px;padding:0 16px;border-top:1px solid rgba(0,0,0,.07);flex:none}
.bw-testlist{display:flex;gap:14px;min-width:0;flex:none}
.bw-test{display:inline-flex;align-items:center;gap:6px;font-family:"JetBrains Mono",monospace;font-size:10.5px;color:#9ca3af;white-space:nowrap}
.bw-test i{width:6px;height:6px;border-radius:50%;border:1px solid #c4c7cf}
.bw-test.pass{color:#15803d}.bw-test.pass i{background:#15803d;border-color:#15803d}
.bw-test.fail{color:#dc2626}.bw-test.fail i{background:#dc2626;border-color:#dc2626}
.bw-testlist.dots{gap:6px}.bw-testlist.dots .bw-test{font-size:0;gap:0}
.bw-btn{flex:none}
.bw-result{margin-left:auto;flex:none;font-family:"JetBrains Mono",monospace;font-size:11px;font-weight:700;white-space:nowrap}
.bw-result.pass{color:#15803d}.bw-result.fail{color:#dc2626}
.bw-tests .bw-btn{margin-left:auto}
.bw-tests .bw-result + .bw-btn{margin-left:0}
.bw-tests .bw-btn .bw-turn{gap:0}

/* report */
.bw-rows{display:flex;flex-direction:column}
.bw-row{padding:14px 16px 15px;border-bottom:1px solid rgba(0,0,0,.07);display:flex;flex-direction:column;gap:5px;animation:bw-in .4s ease both}
.bw-row:last-child{border-bottom:0}
.bw-rowhead{display:flex;align-items:center;justify-content:space-between}
.bw-area{font-size:9px;font-weight:600;letter-spacing:1.2px;text-transform:uppercase;color:#6b7280}
.bw-score{font-family:"JetBrains Mono",monospace;font-size:13px;font-weight:700}
.bw-score.good{color:#15803d}.bw-score.mid{color:#b45309}
.bw-row p{font-size:14px;font-weight:500;line-height:1.4;color:#111}
.bw-cite{font-size:12.5px;color:#4b5563}
.bw-cite span{font-family:"JetBrains Mono",monospace;font-size:11px;color:#4f46e5;margin-right:4px}

@container (max-width:860px){
  .bw-panel{padding:20px;border-radius:24px}
  .bw-frame{grid-template-columns:1fr;border-radius:18px;padding:10px}
  .bw-steps{flex-direction:row;gap:14px;padding:4px 6px}
  .bw-step{flex:1;border-bottom:0;padding:8px 0}
  .bw-steptitle,.bw-steptext,.bw-restart{display:none}
  .bw-body{height:auto;min-height:438px}
  .bw-line{grid-template-columns:1fr;gap:4px}
  .bw-who{flex-direction:row;gap:8px}
  .bw-pick{margin-left:0}
  .bw-bar .bw-label{display:none}
  .bw-editor{font-size:11px;overflow-x:auto}
  .bw-src .bw-turn{display:none}
  .bw-tests{flex-wrap:wrap;height:auto;padding:10px 16px}
  .bw-test{font-size:10px}
  .bw-foot{flex-wrap:wrap;padding:10px 16px}
}
@media (prefers-reduced-motion:reduce){.bw-root *{animation:none!important;transition:none!important}}
`
export { hl, Line, Typed, Turn, CODE }
