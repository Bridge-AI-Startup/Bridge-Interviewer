// Renders the launch video (/animatic-3) to an mp4, one frame at a time, so no frame is dropped
// and the picture cannot drift from the sound. Needs the dev server running (npm run dev) and ffmpeg.
//   node scripts/export-video.mjs [out.mp4] [--fps 60] [--query "music=4"] [--browser chrome]
// How: the page is opened with ?export. Its clock (performance.now, requestAnimationFrame) is
// replaced by one this script moves on by a frame at a time, and every CSS transition and
// animation is held and moved on by the same amount. The sound is rendered apart by the page.
/* global window, document */
import { chromium } from "@playwright/test"
import { spawn } from "node:child_process"
import { mkdtempSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const args = process.argv.slice(2)
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const out = resolve(args[0] && !args[0].startsWith("--") ? args[0] : "launch-video.mp4")
const fps = Number(flag("--fps", 60))
const query = flag("--query", "")
const url = `${flag("--base", "http://localhost:5173")}/animatic-3?export${query ? "&" + query : ""}`

// the installed Chrome, so nothing has to be downloaded; "--browser chromium" uses Playwright's own
const channel = flag("--browser", "chrome")
const browser = await chromium.launch(channel === "chromium" ? {} : { channel })
// "--size 1080x1920" with "--query tall" makes the upright version
const [width, height] = flag("--size", "1920x1080").split("x").map(Number)
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
await page.addInitScript(() => {
    let now = 0, id = 0
    let queue = new Map()
    const held = new Set()
    performance.now = () => now
    Date.now = () => 1700000000000 + now
    window.requestAnimationFrame = (fn) => (queue.set(++id, fn), id)
    window.cancelAnimationFrame = (n) => void queue.delete(n)
    // hold what has just started at its first moment, so it only moves when the clock does
    const hold = () => {
        for (const a of document.getAnimations()) {
            if (held.has(a)) continue
            held.add(a)
            a.pause()
            a.currentTime = 0
        }
    }
    window.__clock = {
        hold,
        step(ms) {
            now += ms
            for (const a of held) {
                if (a.playState === "finished" || a.currentTime === null) { held.delete(a); continue }
                a.currentTime = Number(a.currentTime) + ms
            }
            const run = queue
            queue = new Map()
            for (const fn of run.values()) fn(now)
        },
    }
})
// The dev server pushes a live update to every open page whenever a source file is saved, which
// would stop the cut part-way through a render. Its messages to this page are dropped, so the
// page keeps the code it loaded with.
await page.routeWebSocket(/.*/, (ws) => {
    const server = ws.connectToServer()
    ws.onMessage((m) => server.send(m))
    server.onMessage(() => {})
})
await page.goto(url, { waitUntil: "networkidle" })
page.on("framenavigated", (f) => {
    if (f === page.mainFrame()) throw new Error("the page reloaded during the render")
})
await page.evaluate(() => document.fonts.ready)
const seconds = await page.evaluate(() => window.a3.seconds)
const frames = Math.ceil(seconds * fps)
console.log(`${url}\n${seconds.toFixed(2)} s, ${frames} frames at ${fps} a second`)

const dir = mkdtempSync(join(tmpdir(), "a3-export-"))
const wav = join(dir, "sound.wav")
writeFileSync(wav, Buffer.from(await page.evaluate(() => window.a3.renderSound()), "base64"))

const ffmpeg = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "-", "-i", wav,
    // the colours are converted and labelled as BT.709, the standard for HD video: left unlabelled,
    // players guess, and the lime comes out yellower and duller than it is on the page
    "-vf", "scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-pix_fmt", "yuv420p", // the sound fades over its last moments, so a held note is never cut off
    // a limiter holds the loudest moments 1 dB under the maximum, so nothing distorts when a site re-encodes it
    "-af", `alimiter=limit=0.84:level=false:attack=2:release=60,afade=t=out:st=${(seconds - 0.35).toFixed(3)}:d=0.35`, "-bsf:v", "h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1",
    "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", "-shortest", out], { stdio: ["pipe", "inherit", "inherit"] })
const done = new Promise((ok, fail) => ffmpeg.on("exit", (code) => (code === 0 ? ok() : fail(new Error("ffmpeg exited with " + code)))))

const settle = () => page.evaluate(() => new Promise((r) => setTimeout(() => setTimeout(() => { window.__clock.hold(); r() }, 0), 0)))
await page.evaluate(() => window.a3.play())
await settle()
for (let i = 0; i < frames; i++) {
    const shot = await page.screenshot({ type: "png" })
    if (!ffmpeg.stdin.write(shot)) await new Promise((r) => ffmpeg.stdin.once("drain", r))
    await page.evaluate((ms) => window.__clock.step(ms), 1000 / fps)
    await settle()
    if (i % 120 === 0) console.log(`frame ${i} of ${frames}`)
}
ffmpeg.stdin.end()
await done
await browser.close()
rmSync(dir, { recursive: true, force: true })
console.log("wrote " + out)
