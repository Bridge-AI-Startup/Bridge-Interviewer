/**
 * Checks the E2B runner against real sandboxes: a right and a wrong solution
 * in each language, and an infinite loop. Costs a few cents of E2B time.
 * Run with: npm run smoke:e2b -w apps/server
 */
import { PROBLEMS } from "../src/problems";
import { E2BRunner } from "../src/runner/e2b";
import { runTests } from "../src/services/runs";

const key = process.env.E2B_API_KEY;
if (!key) throw new Error("Set E2B_API_KEY in apps/server/.env");

const runner = new E2BRunner(key, 5 * 60_000);
const problem = PROBLEMS.find((p) => p.id === "window-peaks")!;
let failures = 0;
const check = (label: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${detail ? ` (${detail})` : ""}`);
  if (!ok) failures++;
};

for (const language of ["python", "javascript"] as const) {
  const sessionId = `smoke-${language}`;
  const started = Date.now();
  const right = await runTests(runner, { sessionId, problemId: problem.id, language, code: problem.reference[language], kind: "final" });
  check(`${language}: reference passes`, right.passed === right.total, `${right.passed}/${right.total}, ${Date.now() - started} ms incl. sandbox start`);

  const name = problem.functionName[language];
  const wrong = language === "python" ? `def ${name}(nums, k):\n    return [max(nums[i:i+k]) for i in range(len(nums) - k + 1)]\n` : `function ${name}(nums, k) { const o = []; for (let i = 0; i + k <= nums.length; i++) o.push(Math.max(...nums.slice(i, i + k))); return o; }`;
  const slow = await runTests(runner, { sessionId, problemId: problem.id, language, code: wrong, kind: "hidden" });
  check(`${language}: slow solution times out on big tests`, slow.cases.some((c) => c.status === "timeout"), slow.cases.map((c) => c.status).join(","));

  const loop = language === "python" ? `def ${name}(nums, k):\n    while True: pass\n` : `function ${name}(nums, k) { while (true) {} }`;
  const t = Date.now();
  const looped = await runTests(runner, { sessionId, problemId: problem.id, language, code: loop, kind: "examples" });
  check(`${language}: infinite loop stopped`, looped.cases.every((c) => c.status === "timeout"), `${Date.now() - t} ms`);

  // E2B accepts the TCP connection, then sends nothing back when internet access is off.
  const net = language === "python"
    ? `import socket\ndef ${name}(nums, k):\n    try:\n        s = socket.create_connection(("1.1.1.1", 80), timeout=1)\n        s.sendall(b"GET / HTTP/1.0\\r\\n\\r\\n")\n        s.settimeout(1)\n        return "online" if s.recv(10) else "offline"\n    except Exception:\n        return "offline"\n`
    : `function ${name}(nums, k) { return typeof require === "undefined" && typeof process === "undefined" ? "offline" : "online"; }`;
  const offline = await runTests(runner, { sessionId, problemId: problem.id, language, code: net, kind: "examples" });
  check(`${language}: no internet or Node APIs`, offline.cases[0]?.actual === '"offline"', `${offline.cases[0]?.status} ${offline.cases[0]?.actual ?? offline.cases[0]?.error ?? offline.loadError ?? ""}`);
  await runner.release(sessionId);
}
process.exit(failures ? 1 : 0);
