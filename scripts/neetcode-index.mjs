// Collects facts about NeetCode's problems: name, difficulty, topics, company tags, function signature.
// Question write-ups, solutions and test cases are deliberately not saved: ours are original.
//   node scripts/neetcode-index.mjs [--limit 5]
// Reads only what the site shows signed-out visitors. Safe to stop: a rerun carries on where it left off.
// To refresh everything, delete data/neetcode/index.json first.
import assert from "node:assert/strict"
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"

const BASE = "https://us-central1-neetcode-dd170.cloudfunctions.net"
const OUT = resolve(import.meta.dirname, "../data/neetcode/index.json")
const at = process.argv.indexOf("--limit")
const limit = at < 0 ? Infinity : Number(process.argv[at + 1])
assert(limit > 0, "--limit needs a number above 0")
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

async function call(name, data) {
    for (let attempt = 1; ; attempt++) {
        let problem, retry = true
        try {
            const res = await fetch(`${BASE}/${name}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ data }),
                signal: AbortSignal.timeout(30_000),
            })
            if (res.ok) {
                const body = await res.json()
                return body.data ?? body.result
            }
            problem = `HTTP ${res.status}`
            retry = res.status === 429 || res.status >= 500
        } catch (error) {
            problem = error.message
        }
        if (!retry || attempt === 4) throw new Error(`${name}: ${problem}`)
        await sleep(2000 * 2 ** attempt)
    }
}

/** Only these fields are kept. */
function facts(id, listed, m) {
    const signature = /def\s+(\w+)\(self,?\s*([^)]*)\)/.exec(m.starterCode?.python ?? "")
    return {
        id,
        name: m.name,
        difficulty: m.difficulty,
        topics: m.topics ?? listed.topics ?? [],
        companies: m.company_tags ?? null,
        companiesArePublic: m.free_company_tags ?? null,
        free: m.free ?? listed.free ?? null,
        testCount: m.test_case_count ?? null,
        signature: signature ? { name: signature[1], params: signature[2] } : null,
    }
}

const sample = facts("x", {}, { name: "X", description: "secret", solutions: {}, starterCode: { python: "def go(self, a: int) -> int:" } })
assert.deepEqual(sample.signature, { name: "go", params: "a: int" })
assert(!JSON.stringify(sample).includes("secret"))

let index = {}
try {
    index = JSON.parse(readFileSync(OUT, "utf8"))
} catch (error) {
    if (error.code !== "ENOENT") throw error
}
function save() {
    mkdirSync(dirname(OUT), { recursive: true })
    writeFileSync(`${OUT}.tmp`, JSON.stringify(index, null, 1))
    renameSync(`${OUT}.tmp`, OUT)
}

const list = await call("getProblemListFunctionHttp", {})
assert(list && Object.keys(list).length > 0, "NeetCode returned no problem list")
const todo = Object.keys(list).filter((id) => !index[id]).slice(0, limit)
console.log(`${Object.keys(list).length} listed, ${Object.keys(index).length} saved, fetching ${todo.length}`)

let failedInARow = 0
const failed = []
for (const [i, id] of todo.entries()) {
    try {
        const m = await call("getProblemMetadataFunctionHttp", { problemId: id })
        if (!m?.name) throw new Error("no metadata")
        index[id] = facts(id, list[id], m)
        failedInARow = 0
    } catch (error) {
        failed.push(`${id}: ${error.message}`)
        if (++failedInARow === 5) {
            save()
            throw new Error(`Stopped after 5 failures in a row. Last: ${error.message}`, { cause: error })
        }
    }
    if (i % 25 === 24) {
        save()
        console.log(`${i + 1}/${todo.length}`)
    }
    await sleep(300)
}
save()
console.log(`Saved ${Object.keys(index).length} to ${OUT}. Failed: ${failed.length}`)
for (const line of failed) console.log(`  ${line}`)
if (failed.length > 0) process.exitCode = 1
