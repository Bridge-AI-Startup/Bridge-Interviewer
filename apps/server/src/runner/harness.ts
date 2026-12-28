/**
 * Scripts that run the person's code inside the sandbox. They load the code,
 * call the named function once per test case with a per-case time limit, and
 * print one result line. Comparison with expected output happens on the
 * server, so expected answers never enter the sandbox.
 */

export const RESULT_MARKER_ENV = "RESULT_MARKER";
export const PER_CASE_TIMEOUT_SECONDS = 2;
export const MAX_CAPTURED_OUTPUT = 2000;

export const PYTHON_HARNESS = String.raw`
import contextlib, io, json, os, signal, sys, traceback

MARKER = os.environ.pop("${RESULT_MARKER_ENV}", "__RESULT__")
FN = sys.argv[1]
LIMIT = ${PER_CASE_TIMEOUT_SECONDS}
CAP = ${MAX_CAPTURED_OUTPUT}
SOURCE = sys.argv[2]
HEAVY = len(sys.argv) > 3
LOAD_LIMIT = 10 if HEAVY else LIMIT

try:
    import resource
    if not HEAVY:
        resource.setrlimit(resource.RLIMIT_AS, (384 * 1024 * 1024, 384 * 1024 * 1024))
except Exception:
    pass
sys.setrecursionlimit(20000)


class CappedWriter(io.TextIOBase):
    def __init__(self):
        self.parts, self.size = [], 0

    def write(self, text):
        if self.size < CAP:
            self.parts.append(text[: CAP - self.size])
        self.size += len(text)
        return len(text)

    def value(self):
        text = "".join(self.parts)
        return text + ("\n…output truncated" if self.size > CAP else "")


class CaseTimeout(BaseException):
    pass


def on_alarm(signum, frame):
    raise CaseTimeout()


signal.signal(signal.SIGALRM, on_alarm)


def short_error(exc):
    frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == "solution.py"]
    where = f" (line {frames[-1].lineno})" if frames else ""
    return f"{type(exc).__name__}: {exc}{where}"[:500]


def emit(payload):
    sys.__stdout__.write("\n" + MARKER + json.dumps(payload) + "\n")
    sys.__stdout__.flush()


with open("cases.json") as f:
    cases = json.load(f)

# The driver is ours. It loads first: torch and the database connection take longer than a test may.
drive = None
namespace = {"__name__": "solution"}
if os.path.getsize("driver.py"):
    driver = {"__name__": "driver"}
    with open("driver.py") as f:
        exec(compile(f.read(), "driver.py", "exec"), driver)
    drive = driver["drive"]
    namespace.update(driver.get("PROVIDES", {}))

load_out = CappedWriter()
try:
    with open(SOURCE) as f:
        source = f.read()
    signal.setitimer(signal.ITIMER_REAL, LOAD_LIMIT)
    if SOURCE == "solution.py":
        with contextlib.redirect_stdout(load_out):
            exec(compile(source, "solution.py", "exec"), namespace)
    signal.setitimer(signal.ITIMER_REAL, 0)
except CaseTimeout:
    emit({"loadError": "Your code took too long to load. Is there a loop outside the function?"})
    sys.exit(0)
except BaseException as exc:
    signal.setitimer(signal.ITIMER_REAL, 0)
    emit({"loadError": short_error(exc)})
    sys.exit(0)

fn = namespace.get(FN)
# A driver named "_" judges the whole program, so there is no one name to look for.
if not callable(fn) and not (drive and FN == "_"):
    emit({"loadError": f"Define a function named {FN}."})
    sys.exit(0)

if drive:
    import types
    solution = types.SimpleNamespace(**{**namespace, "source": source, "printed": load_out.value()})
    fn = lambda *args: drive(solution, list(args))

results = []
for args in cases:
    out = CappedWriter()
    try:
        signal.setitimer(signal.ITIMER_REAL, LIMIT)
        with contextlib.redirect_stdout(out):
            value = fn(*args)
        signal.setitimer(signal.ITIMER_REAL, 0)
        if isinstance(value, tuple):
            value = list(value)
        try:
            json.dumps(value)
            results.append({"status": "ok", "value": value, "stdout": out.value()})
        except (TypeError, ValueError):
            results.append({"status": "error", "error": f"Returned a {type(value).__name__}, which can't be compared. Return a list, number, string or bool.", "stdout": out.value()})
    except CaseTimeout:
        results.append({"status": "timeout", "stdout": out.value()})
    except RecursionError:
        signal.setitimer(signal.ITIMER_REAL, 0)
        results.append({"status": "error", "error": "RecursionError: recursion went too deep", "stdout": out.value()})
    except BaseException as exc:
        signal.setitimer(signal.ITIMER_REAL, 0)
        results.append({"status": "error", "error": short_error(exc), "stdout": out.value()})

emit({"results": results})
`;

export const NODE_HARNESS = String.raw`
const fs = require("fs");
const vm = require("vm");

const MARKER = process.env.${RESULT_MARKER_ENV} || "__RESULT__";
delete process.env.${RESULT_MARKER_ENV};
const FN = process.argv[2];
const LIMIT_MS = ${PER_CASE_TIMEOUT_SECONDS} * 1000;
const CAP = ${MAX_CAPTURED_OUTPUT};

const emit = (payload) => process.stdout.write("\n" + MARKER + JSON.stringify(payload) + "\n");

let captured = "";
let capturedSize = 0;
const write = (...parts) => {
  const line = parts.map((p) => (typeof p === "string" ? p : safeFormat(p))).join(" ") + "\n";
  if (capturedSize < CAP) captured += line.slice(0, CAP - capturedSize);
  capturedSize += line.length;
};
function safeFormat(value) {
  try { return require("util").inspect(value, { depth: 4, breakLength: 120 }); } catch { return String(value); }
}
const takeOutput = () => {
  const text = captured + (capturedSize > CAP ? "\n…output truncated" : "");
  captured = ""; capturedSize = 0;
  return text;
};

const consoleShim = { log: write, info: write, warn: write, error: write, debug: write, table: write };
const moduleShim = { exports: {} };
const context = vm.createContext({ console: consoleShim, module: moduleShim, exports: moduleShim.exports });

function shortError(err) {
  if (err && err.code === "ERR_SCRIPT_EXECUTION_TIMEOUT") return null;
  const name = (err && err.name) || "Error";
  const message = err && err.message !== undefined ? err.message : String(err);
  const match = err && typeof err.stack === "string" ? err.stack.match(/solution\.js:(\d+)/) : null;
  return (name + ": " + message + (match ? " (line " + match[1] + ")" : "")).slice(0, 500);
}

const cases = JSON.parse(fs.readFileSync("cases.json", "utf8"));
const driverSource = fs.readFileSync("driver.js", "utf8");
let drive = null;
if (driverSource) {
  const driver = vm.runInContext("(() => {" + driverSource + "\nreturn { drive, PROVIDES }; })()", context, { filename: "driver.js", timeout: LIMIT_MS });
  drive = driver.drive;
  Object.assign(context, driver.PROVIDES);
}
try {
  vm.runInContext(fs.readFileSync("solution.js", "utf8"), context, { filename: "solution.js", timeout: LIMIT_MS });
} catch (err) {
  const message = shortError(err);
  emit({ loadError: message || "Your code took too long to load. Is there a loop outside the function?" });
  process.exit(0);
}
takeOutput();

const found = vm.runInContext(
  "typeof " + FN + " === 'function' ? " + FN + " : (typeof module.exports === 'function' ? module.exports : module.exports && module.exports." + FN + ")",
  context,
);
if (typeof found !== "function") {
  emit({ loadError: "Define a function named " + FN + "." });
  process.exit(0);
}
context.__solution = drive ? (...args) => drive(args) : found;

const results = [];
for (const args of cases) {
  context.__argsJson = JSON.stringify(args);
  try {
    const json = vm.runInContext(
      "(() => { const r = __solution(...JSON.parse(__argsJson)); if (r && typeof r.then === 'function') return '__PROMISE__'; return r === undefined ? '__UNDEFINED__' : JSON.stringify(r); })()",
      context,
      { filename: "harness.js", timeout: LIMIT_MS },
    );
    if (json === "__PROMISE__") {
      results.push({ status: "error", error: "Returned a Promise. Remove async from the function.", stdout: takeOutput() });
    } else if (json === "__UNDEFINED__") {
      results.push({ status: "error", error: "Returned undefined. Did you forget a return statement?", stdout: takeOutput() });
    } else {
      results.push({ status: "ok", value: JSON.parse(json), stdout: takeOutput() });
    }
  } catch (err) {
    const message = shortError(err);
    results.push(message ? { status: "error", error: message, stdout: takeOutput() } : { status: "timeout", stdout: takeOutput() });
  }
}
emit({ results });
`;
