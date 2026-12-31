import { useEffect, useState } from "react"
import { Link } from "react-router"
import { FOUNDERS } from "./founders"

// The About page: why Bridge exists, who made it, and what the founders write.
// It replaced the Bridge Notes page (copied from the old bridge-jobs.com) on 2026-12-30 and keeps its
// three posts and their pictures. `/notes` now comes here. The look is the landing page's.
const POSTS = [
    { title: "The Human's Role in Engineering", image: "humans-role", href: "https://saazmahadkar.substack.com/p/the-humans-role-in-engineering" },
    { title: "We Made Applying Easier. Did We Make Hiring Worse?", image: "applying", href: "https://saazmahadkar.substack.com/p/we-made-applying-easier-did-we-make" },
    { title: "Why Leetcode Fails in the AI Era", image: "leetcode", href: "https://substack.com/@saazmahadkar/note/p-195481000" },
]
const ARCHIVE = "https://substack.com/@saazmahadkar"

export function AboutPage() {
    // Arriving from a link low on the landing page keeps that scroll position; start at the top instead.
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])
    // The same nav as the landing page: a plain bar at the top that draws in to a floating pill once you scroll.
    const [scrolled, setScrolled] = useState(false)
    useEffect(() => {
        const on = () => setScrolled(window.scrollY > 60)
        on()
        window.addEventListener("scroll", on, { passive: true })
        return () => window.removeEventListener("scroll", on)
    }, [])
    return (
        <div className="ab">
            <style>{CSS}</style>
            <header className={"ab-nav" + (scrolled ? " scrolled" : "")}>
                <div className="ab-wrap ab-navin">
                    <Link className="ab-logo" to="/">
                        <img src="/logo.png" alt="" width="36" height="36" />
                        Bridge
                    </Link>
                    <nav>
                        <Link to="/about" aria-current="page">
                            About
                        </Link>
                        <Link to="/login">Log in</Link>
                    </nav>
                    <Link className="ab-pill" to="/">
                        Start<span className="more">&nbsp;an interview</span>
                    </Link>
                </div>
            </header>

            <main>
                <section className="ab-wrap ab-top">
                    <span className="ab-label ab-in">About</span>
                    <h1 className="ab-in" style={{ animationDelay: "90ms" }}>
                        Interviewing is a skill. <span className="dim">We built a place to</span>{" "}
                        <mark>practice it.</mark>
                    </h1>
                </section>

                <section className="ab-wrap ab-who ab-in" style={{ animationDelay: "240ms" }}>
                    <div className="ab-story">
                        <p>
                            We started Bridge after seeing too many talented builders get filtered out by hiring systems that
                            reward memorization over real ability. Our first product was for the companies doing the hiring: a
                            better way to see who can actually build.
                        </p>
                        <p>
                            We kept coming back to the person on the other side of the interview. Thinking out loud, explaining
                            a trade-off, recovering from a mistake while someone watches: that takes practice too. So Bridge is
                            now for candidates, with an interviewer that talks back.
                        </p>
                    </div>
                    <div className="ab-people">
                        {FOUNDERS.map((f) => (
                            <figure key={f.name}>
                                <img src={f.photo} alt="" />
                                <figcaption>
                                    <i>{f.role}</i>
                                    <b>
                                        {f.linkedin ? (
                                            <a href={f.linkedin} target="_blank" rel="noreferrer">
                                                {f.name}{"\u00a0"}<em aria-hidden>↗</em>
                                            </a>
                                        ) : (
                                            f.name
                                        )}
                                    </b>
                                    <span>{f.line}</span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                </section>

                <section className="ab-wrap ab-notes">
                    <div className="ab-noteshead">
                        <div>
                            <span className="ab-label">Notes</span>
                            <h2>What we're writing</h2>
                        </div>
                        <p>How engineering is shifting with AI, how hiring is changing with it, and what we learn along the way.</p>
                    </div>
                    <div className="ab-grid">
                        {POSTS.map((p) => (
                            <a key={p.image} className="ab-card" href={p.href} target="_blank" rel="noreferrer">
                                <span className="ab-pic">
                                    <img src={`/landing/notes/${p.image}.jpg`} alt="" loading="lazy" />
                                </span>
                                <span className="ab-title">
                                    {p.title}{"\u00a0"}<em aria-hidden>↗</em>
                                </span>
                            </a>
                        ))}
                    </div>
                    <a className="ab-all" href={ARCHIVE} target="_blank" rel="noreferrer">
                        See the full archive <em aria-hidden>↗</em>
                    </a>
                </section>

                <section className="ab-end">
                    <div className="ab-wrap ab-endin">
                        <h2>Say it out loud before it counts.</h2>
                        <Link className="ab-pill light" to="/">
                            Start an interview
                        </Link>
                    </div>
                    <footer className="ab-wrap">
                        <span>Never shared with employers</span>
                        <span style={{ display: "flex", gap: 20 }}>
                            <Link to="/terms">Terms</Link>
                            <Link to="/privacy">Privacy</Link>
                        </span>
                    </footer>
                </section>
            </main>
        </div>
    )
}

const MONO = `font-family:"Geist Mono","JetBrains Mono",monospace;letter-spacing:.42px;text-transform:uppercase`
const CSS = `
.ab{min-height:100vh;background:#fcfcfa;color:#21201c;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.ab a{color:inherit;text-decoration:none}
.ab em{font-style:normal}
.ab-wrap{max-width:1212px;margin:0 auto;padding:0 48px;box-sizing:border-box}
.ab-nav{position:fixed;inset:0 0 auto;z-index:20;pointer-events:none}
.ab-navin{pointer-events:auto;display:flex;align-items:center;height:68px;gap:36px;border:1px solid transparent;border-radius:999px;transition:max-width .6s cubic-bezier(.2,.7,.2,1),height .6s cubic-bezier(.2,.7,.2,1),margin .6s cubic-bezier(.2,.7,.2,1),padding .6s cubic-bezier(.2,.7,.2,1),background .4s,box-shadow .4s,border-color .4s}
.ab-nav.scrolled .ab-navin{max-width:680px;height:54px;margin-top:12px;padding:0 10px 0 16px;gap:22px;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(18px) saturate(1.6);backdrop-filter:blur(18px) saturate(1.6);border-color:rgba(0,0,0,.06);box-shadow:0 10px 40px rgba(0,0,0,.14)}
.ab main{padding-top:68px}
.ab-in{opacity:0;transform:translateY(14px);animation:ab-up .8s cubic-bezier(.2,.7,.2,1) forwards}
@keyframes ab-up{to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.ab-in{animation:none;opacity:1;transform:none}}
.ab-logo{display:flex;align-items:center;gap:8px;font-size:18px;margin-right:auto}
.ab-logo img{display:block;width:36px;height:36px;object-fit:cover}
.ab-nav nav{display:flex;gap:26px}
.ab-nav nav a{${MONO};font-size:12.5px;color:rgba(33,32,28,.7);transition:color .2s}
.ab-nav nav a:hover,.ab-nav nav a[aria-current]{color:#21201c}
.ab-pill{display:inline-flex;align-items:center;height:34px;padding:0 13px;border-radius:999px;background:#21201c;color:#fff!important;${MONO};font-size:14px;white-space:nowrap;transition:transform .2s,background .2s}
.ab-pill:hover{background:#000;transform:translateY(-1px)}
.ab-pill.light{background:#fff;color:#21201c!important}
.ab-pill.light:hover{background:#f1f1ee}
.ab-label{display:block;${MONO};font-size:12.5px;color:rgba(33,32,28,.55)}
.ab h1,.ab h2{margin:0;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500}
.ab-top{padding-top:56px}
.ab h1{margin-top:22px;max-width:1000px;font-size:clamp(34px,5.4vw,68px);line-height:1.12;letter-spacing:-.03em}
.ab h1 .dim{color:rgba(33,32,28,.63)}
/* inline-block with its own line height, so the fill is the height of the letters and stays clear of the line above */
.ab mark{display:inline-block;background:#dff23c;color:inherit;line-height:1;padding:.02em .1em .07em;margin:0 -.1em;border-radius:.12em}
.ab-who{display:grid;grid-template-columns:5fr 6fr;gap:72px;align-items:start;padding-top:72px}
.ab-story{padding-top:20px;border-top:1px solid rgba(33,32,28,.14)}
.ab-story p{margin:0 0 20px;font-size:20px;line-height:1.45;color:rgba(33,32,28,.9)}
.ab-story p:last-child{margin-bottom:0}
.ab-people{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.ab-people figure{margin:0}
.ab-people img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:20px;filter:grayscale(1) contrast(1.06);background:#e9e9e4}
.ab-people i{display:block;margin-top:16px;font-style:normal;${MONO};font-size:12px;color:rgba(33,32,28,.55)}
.ab-people b{display:block;margin-top:8px;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;font-size:22px;line-height:1.2;letter-spacing:-.2px}
.ab-people b em{font-size:15px;color:rgba(33,32,28,.4);transition:color .2s}
.ab-people b a:hover em{color:#21201c}
.ab-people span{display:block;white-space:pre-line;margin-top:8px;font-size:15px;line-height:1.4;color:rgba(33,32,28,.7)}
.ab-notes{padding-top:136px;padding-bottom:128px}
.ab-noteshead{display:grid;grid-template-columns:5fr 6fr;gap:72px;align-items:end;padding-top:20px;border-top:1px solid rgba(33,32,28,.14)}
.ab h2{margin-top:14px;font-size:clamp(30px,3.6vw,44px);line-height:1.12;letter-spacing:-.4px}
.ab-noteshead p{margin:0;max-width:520px;font-size:18px;line-height:1.45;color:rgba(33,32,28,.7)}
.ab-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:48px}
.ab-card{display:block}
.ab-pic{display:block;aspect-ratio:5/4;border-radius:20px;overflow:hidden;background:#e9e9e4}
.ab-pic img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s cubic-bezier(.2,.7,.2,1)}
.ab-card:hover .ab-pic img{transform:scale(1.03)}
.ab-title{display:block;margin-top:16px;max-width:320px;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;font-size:20px;line-height:1.25;letter-spacing:-.2px}
.ab-title em,.ab-all em{color:rgba(33,32,28,.4);transition:color .2s}
.ab-card:hover .ab-title em,.ab-all:hover em{color:#21201c}
.ab-all{display:inline-block;margin-top:44px;${MONO};font-size:12.5px;color:rgba(33,32,28,.7)}
.ab-all:hover{color:#21201c}
.ab-end{border-radius:44px 44px 0 0;background:#161614;color:#fff}
.ab-endin{display:flex;flex-direction:column;align-items:flex-start;gap:26px;padding-top:120px;padding-bottom:110px}
.ab-end h2{margin:0;max-width:900px;font-size:clamp(38px,6.6vw,88px);letter-spacing:-.03em;line-height:1.02}
.ab footer{display:flex;justify-content:space-between;gap:20px;padding-top:28px;padding-bottom:36px;${MONO};font-size:12px;color:rgba(255,255,255,.5)}
.ab footer a{color:rgba(255,255,255,.82);text-decoration:underline;text-underline-offset:3px}
@media (max-width:520px){.ab-nav .more{display:none}.ab-nav nav{gap:14px}.ab-nav .ab-navin{gap:14px}}
@media (max-width:860px){
  .ab-wrap{padding-left:20px;padding-right:20px}
  .ab-nav.scrolled .ab-navin{max-width:calc(100% - 24px)}
  .ab-navin{gap:18px}
  .ab-logo{flex-shrink:0}
  .ab-navin .ab-pill{height:32px;padding:0 11px;font-size:12px}
  .ab-nav nav a{white-space:nowrap}
  .ab-nav.scrolled .ab-navin{gap:14px}
  .ab-top{padding-top:36px}
  .ab-who{grid-template-columns:1fr;gap:44px;padding-top:48px}
  .ab-story p{font-size:18px}
  .ab-people{gap:16px}
  .ab-people b{font-size:19px}
  .ab-notes{padding-top:88px;padding-bottom:88px}
  .ab-noteshead{grid-template-columns:1fr;gap:16px}
  .ab-grid{grid-template-columns:1fr;gap:36px;margin-top:36px}
  .ab-end{border-radius:28px 28px 0 0}
  .ab-endin{padding-top:80px;padding-bottom:72px}
}
`
