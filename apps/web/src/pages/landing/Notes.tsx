import { Link } from "react-router"

// Bridge Notes, from the old bridge-jobs.com site: its three posts and their pictures. The intro was rewritten
// on 2026-12-28 for candidates; the old one pitched hiring teams.
const POSTS = [
    { title: ["The Human's Role", "in Engineering"], image: "humans-role", href: "https://saazmahadkar.substack.com/p/the-humans-role-in-engineering" },
    { title: ["We Made Applying Easier.", "Did We Make Hiring Worse?"], image: "applying", href: "https://saazmahadkar.substack.com/p/we-made-applying-easier-did-we-make" },
    { title: ["Why Leetcode", "Fails in the AI Era"], image: "leetcode", href: "https://substack.com/@saazmahadkar/note/p-195481000" },
]
const ARCHIVE = "https://substack.com/@saazmahadkar"

export function NotesPage() {
    return (
        <div className="nt">
            <style>{CSS}</style>
            <header className="nt-nav">
                <Link className="nt-logo" to="/">
                    <img src="/logo.png" alt="" width="36" height="36" />
                    Bridge
                </Link>
                <nav>
                    <a href="/#how">Demo</a>
                    <a href="/#feedback">Feedback</a>
                    <a href="/#problems">Problems</a>
                    <Link to="/notes" aria-current="page">
                        Notes
                    </Link>
                </nav>
                <Link className="nt-start" to="/">
                    Start an interview
                </Link>
            </header>

            <main>
                <section className="nt-top">
                    <h1>Bridge Notes</h1>
                    <p className="nt-sub">Notes from the founders of Bridge</p>
                    <p className="nt-intro">
                        We started Bridge after seeing too many talented builders get filtered out by hiring systems that reward
                        memorization over real ability. Our first product was for the companies doing the hiring: a better way
                        to see who can actually build. We kept coming back to the person on the other side of the interview.
                        Interviewing is a skill of its own: thinking out loud, explaining a trade-off, recovering from a mistake
                        while someone watches. So Bridge is now for candidates, a place to practice that with an interviewer
                        that talks back. This is where we write about that change, about how engineering is shifting with AI,
                        and about what we learn along the way.
                    </p>
                </section>

                <section className="nt-posts">
                    <h2>Some of my favorite posts</h2>
                    <div className="nt-grid">
                        {POSTS.map((p) => (
                            <a key={p.image} className="nt-card" href={p.href} target="_blank" rel="noreferrer">
                                <img src={`/landing/notes/${p.image}.jpg`} alt="" loading="lazy" />
                                <span className="nt-title">
                                    {p.title[0]}
                                    <br />
                                    {p.title[1]}
                                </span>
                            </a>
                        ))}
                    </div>
                    <a className="nt-all" href={ARCHIVE} target="_blank" rel="noreferrer">
                        See the full archive
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M11.644 1.59a.75.75 0 0 1 .712 0l9.75 5.25a.75.75 0 0 1 0 1.32l-9.75 5.25a.75.75 0 0 1-.712 0l-9.75-5.25a.75.75 0 0 1 0-1.32l9.75-5.25Z" />
                            <path d="m3.265 10.602 7.668 4.129a2.25 2.25 0 0 0 2.134 0l7.668-4.13 1.37.739a.75.75 0 0 1 0 1.32l-9.75 5.25a.75.75 0 0 1-.71 0l-9.75-5.25a.75.75 0 0 1 0-1.32l1.37-.738Z" />
                            <path d="m10.933 19.231-7.668-4.13-1.37.739a.75.75 0 0 0 0 1.32l9.75 5.25c.221.12.489.12.71 0l9.75-5.25a.75.75 0 0 0 0-1.32l-1.37-.738-7.668 4.13a2.25 2.25 0 0 1-2.134-.001Z" />
                        </svg>
                    </a>
                </section>
            </main>
        </div>
    )
}

const CSS = `
.nt{min-height:100vh;background:#fff;color:#21201c;font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.nt a{color:inherit;text-decoration:none}
.nt-nav{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:36px;height:76px;max-width:1112px;margin:0 auto;padding:0 24px;background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.nt-logo{display:flex;align-items:center;gap:8px;font-size:18px;margin-right:auto}
.nt-logo img{display:block;width:36px;height:36px;object-fit:cover}
.nt-nav nav{display:flex;gap:26px}
.nt-nav nav a{font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12.5px;letter-spacing:.42px;text-transform:uppercase;color:rgba(33,32,28,.7);transition:color .2s}
.nt-nav nav a:hover,.nt-nav nav a[aria-current]{color:#21201c}
.nt-start{display:inline-flex;align-items:center;height:36px;padding:0 15px;border-radius:999px;background:#21201c;color:#fff!important;font-family:"Geist Mono","JetBrains Mono",monospace;font-size:12.5px;letter-spacing:.42px;text-transform:uppercase}
.nt-top{max-width:848px;margin:0 auto;padding:118px 24px 0}
.nt h1{margin:0;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;font-size:clamp(54px,8.4vw,100px);line-height:1.1;letter-spacing:-1px}
.nt-sub,.nt-intro{margin:6px 0 0;font-size:20px;line-height:26px;color:rgba(33,32,28,.9)}
.nt-intro{margin-top:60px}
.nt-posts{max-width:1112px;margin:0 auto;padding:112px 24px 90px;text-align:center}
.nt h2{margin:0;font-family:"Inter Display",Inter,system-ui,sans-serif;font-weight:500;font-size:clamp(28px,3.4vw,38px);line-height:1.1;letter-spacing:-.2px}
.nt-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:60px;text-align:left}
.nt-card{position:relative;display:block;aspect-ratio:3/4;border-radius:20px;overflow:hidden}
.nt-card img{display:block;width:100%;height:100%;object-fit:cover;opacity:.86;transition:transform .5s cubic-bezier(.2,.7,.2,1),opacity .3s}
.nt-card:hover img{transform:scale(1.03);opacity:1}
.nt-title{position:absolute;left:8px;right:8px;bottom:8px;padding:20px;border-radius:16px;background:rgba(255,255,255,.6);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);font-family:"Instrument Serif",Georgia,serif;font-size:clamp(20px,1.9vw,26px);line-height:1.2;letter-spacing:-.02em;color:#101010}
.nt-all{display:inline-flex;align-items:center;gap:12px;height:44px;margin-top:60px;padding:0 24px 0 32px;border-radius:99px;background:#101010;color:#fff!important;font-family:"Instrument Serif",Georgia,serif;font-size:18px;letter-spacing:-.01em}
.nt-all svg{width:16px;height:16px}
@media (max-width:860px){
  .nt-nav nav{display:none}
  .nt-top{padding-top:64px}
  .nt-intro{margin-top:36px;font-size:18px}
  .nt-posts{padding-top:72px}
  .nt-grid{grid-template-columns:1fr;max-width:420px;margin-left:auto;margin-right:auto;margin-top:40px}
}
`
