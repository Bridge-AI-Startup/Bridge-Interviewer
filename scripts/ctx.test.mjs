// Tests scripts/ctx.sh with two people's clones of a throwaway GitHub stand-in.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const INDEX = "state/decisions/index.md";
const TASKS = "state/tasks.md";
let base, github, saaz, aditya;

const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
// These tests may themselves run inside a git hook.
for (const name of Object.keys(env)) if (/^GIT_(DIR|INDEX_FILE|WORK_TREE|PREFIX)$/.test(name)) delete env[name];

const git = (cwd, ...args) => execFileSync("git", args, { cwd, env, encoding: "utf8", stdio: "pipe" });
const sync = (cwd, ...args) =>
  execFileSync("sh", ["scripts/ctx.sh", ...args], { cwd, env, encoding: "utf8", input: "" });
const shared = (file) => git(github, "show", `ctx:${file}`);
const append = (person, file, text) => writeFileSync(join(person, ".ctx", file), text, { flag: "a" });

function identify(dir, name) {
  git(dir, "config", "user.name", name);
  git(dir, "config", "user.email", `${name}@example.com`);
}

function clone(name) {
  const dir = join(base, name);
  git(base, "clone", "--quiet", github, dir);
  identify(dir, name);
  git(dir, "config", "core.hooksPath", ".githooks");
  return dir;
}

function pushMain(withLists) {
  const seed = join(base, "seed");
  for (const path of ["scripts/ctx.sh", ".githooks"]) cpSync(join(repo, path), join(seed, path), { recursive: true });
  if (withLists) cpSync(join(repo, "scripts/ctx-seed"), join(seed, "scripts/ctx-seed"), { recursive: true });
  writeFileSync(join(seed, ".gitignore"), ".ctx/\n");
  git(seed, "add", "-A");
  git(seed, "commit", "--quiet", "-m", "code");
  git(seed, "push", "--quiet", "origin", "main");
}

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "ctx-test-"));
  github = join(base, "github.git");
  const seed = join(base, "seed");
  git(base, "init", "--quiet", "--bare", "-b", "main", github);
  git(base, "init", "--quiet", "-b", "ctx", seed);
  identify(seed, "seed");
  git(seed, "remote", "add", "origin", github);
  mkdirSync(join(seed, "feed"));
  writeFileSync(join(seed, "README.md"), "The rules.\n");
  writeFileSync(join(seed, "feed/saaz.md"), "# Saaz\n");
  git(seed, "add", "-A");
  git(seed, "commit", "--quiet", "-m", "notes");
  git(seed, "push", "--quiet", "origin", "ctx");
  git(seed, "checkout", "--quiet", "--orphan", "main");
  git(seed, "rm", "-rfq", ".");
});

afterEach(() => rmSync(base, { recursive: true, force: true }));

function bothJoin() {
  pushMain(true);
  saaz = clone("saaz");
  aditya = clone("aditya");
  sync(saaz, "--start");
  return sync(aditya, "--start");
}

test("the first sync after merging creates the lists and prints them", () => {
  const out = bothJoin();
  assert.match(out, /Decisions already made/);
  assert.match(out, /Task list/);
  assert.match(out, /The rules\./);
  assert.equal(shared(INDEX), readFileSync(join(repo, "scripts/ctx-seed", INDEX), "utf8"));
});

test("an unmerged branch does not add the lists", () => {
  pushMain(false);
  saaz = clone("saaz");
  cpSync(join(repo, "scripts/ctx-seed"), join(saaz, "scripts/ctx-seed"), { recursive: true });
  git(saaz, "checkout", "--quiet", "-b", "proposal");
  git(saaz, "add", "-A");
  git(saaz, "commit", "--quiet", "-m", "proposal");
  sync(saaz, "--start");
  assert.throws(() => shared(INDEX));
});

test("the lists and the notes can be printed separately", () => {
  bothJoin();
  assert.doesNotMatch(sync(aditya, "--start", "--only", "lists"), /The rules\./);
  assert.doesNotMatch(sync(aditya, "--start", "--only", "notes"), /Decisions already made/);
});

test("the starting lists respect their own limits", () => {
  const out = bothJoin();
  assert.doesNotMatch(out, /the limit is 50/);
  assert.ok(sync(aditya, "--start", "--only", "lists").length < 10_000);
});

test("a decision list over 50 lines asks to be shortened", () => {
  bothJoin();
  append(aditya, INDEX, "- One more decision.\n".repeat(50));
  assert.match(sync(aditya, "--start"), /the limit is 50/);
});

test("long notes are trimmed from the oldest, to fit Claude Code's limit", () => {
  bothJoin();
  const lines = Array.from({ length: 15 }, (_, i) => `note ${i} ${"x".repeat(1500)}`);
  append(saaz, "feed/saaz.md", lines.join("\n") + "\n");
  sync(saaz);
  const out = sync(aditya, "--start", "--only", "notes");
  assert.ok(out.length < 10_000);
  assert.match(out, /note 14 /);
  assert.doesNotMatch(out, /note 0 /);
});

test("both people can add to the same list at once", () => {
  bothJoin();
  append(saaz, INDEX, "- From Saaz.\n");
  append(aditya, INDEX, "- From Aditya.\n");
  sync(saaz);
  sync(aditya);
  assert.match(shared(INDEX), /From Saaz/);
  assert.match(shared(INDEX), /From Aditya/);
});

test("a commit, pull or push made with any tool shares notes", () => {
  bothJoin();
  append(aditya, "feed/aditya.md", "on commit\n");
  writeFileSync(join(aditya, "code.txt"), "code\n");
  git(aditya, "add", "code.txt");
  git(aditya, "commit", "--quiet", "-m", "change code");
  assert.match(shared("feed/aditya.md"), /on commit/);
  // The notes stay out of the code commit.
  assert.equal(git(aditya, "show", "--format=", "--name-only", "HEAD").trim(), "code.txt");

  append(aditya, "feed/aditya.md", "on push\n");
  git(aditya, "push", "--quiet", "origin", "main");
  assert.match(shared("feed/aditya.md"), /on push/);

  append(saaz, "feed/saaz.md", "on pull\n");
  git(saaz, "pull", "--quiet", "origin", "main");
  assert.match(shared("feed/saaz.md"), /on pull/);
});

test("git hooks do nothing on a machine that never joined the notes", () => {
  pushMain(true);
  saaz = clone("saaz");
  git(saaz, "commit", "--quiet", "--allow-empty", "-m", "x");
  assert.ok(!existsSync(join(saaz, ".ctx")));
});

test("a failed sync says so, and the note goes out next time", () => {
  bothJoin();
  append(aditya, "feed/aditya.md", "kept\n");
  git(aditya, "remote", "set-url", "origin", join(base, "gone.git"));
  assert.match(sync(aditya, "--start"), /problem: could not reach GitHub/);
  git(aditya, "remote", "set-url", "origin", github);
  assert.doesNotMatch(sync(aditya, "--start"), /Shared notes problem/);
  assert.match(shared("feed/aditya.md"), /kept/);
});

test("a refused push says so", () => {
  bothJoin();
  const hook = join(github, "hooks/pre-receive");
  writeFileSync(hook, "#!/bin/sh\nexit 1\n");
  chmodSync(hook, 0o755);
  append(aditya, "feed/aditya.md", "refused\n");
  assert.match(sync(aditya, "--start"), /problem: GitHub refused/);
});

test("a real conflict says so, and is never published half-fixed", () => {
  bothJoin();
  for (const [person, text] of [[saaz, "one\n"], [aditya, "two\n"]]) {
    writeFileSync(join(person, ".ctx/README.md"), text);
  }
  sync(saaz);
  assert.match(sync(aditya, "--start"), /problem: your notes conflict/);
  assert.throws(() => git(join(aditya, ".ctx"), "rebase", "origin/ctx"));
  assert.match(sync(aditya, "--start"), /problem: a rebase is unfinished/);
  assert.equal(shared("README.md"), "one\n");
});

test("syncs running at the same time lose nothing", async () => {
  bothJoin();
  append(saaz, "feed/saaz.md", "s1\n");
  append(aditya, TASKS, "- a1\n");
  await Promise.all(
    [saaz, aditya, aditya, saaz].map(
      (cwd) =>
        new Promise((done) =>
          spawn("sh", ["scripts/ctx.sh"], { cwd, env, stdio: "ignore" }).on("exit", done),
        ),
    ),
  );
  assert.match(shared("feed/saaz.md"), /s1/);
  assert.match(shared(TASKS), /a1/);
});

const NOW = "now/saaz.md";
const writeNow = (text) => {
  mkdirSync(join(saaz, ".ctx/now"), { recursive: true });
  writeFileSync(join(saaz, ".ctx", NOW), text);
};

test("a now page older than its owner's newest note says so", () => {
  bothJoin();
  append(saaz, "feed/saaz.md", "2026-12-05 finding: something new\n");
  writeNow("# Saaz, now\nUpdated: 2026-12-01\n\n## Video\n**Working on:** the cut\n");
  assert.match(sync(saaz, "--remind"), /Now page out of date: .*says 2026-12-01 and saaz's newest note is from 2026-12-05/);
  assert.match(sync(saaz, "--start", "--only", "notes"), /Now page out of date/);
  writeNow("# Saaz, now\nUpdated: 2026-12-05\n\n## Video\n**Working on:** the cut\n");
  assert.doesNotMatch(sync(saaz, "--remind"), /Now page/);
});

test("a now page that is too long, or has no date, says so", () => {
  bothJoin();
  writeNow(`# Saaz, now\nUpdated: 2026-12-05\n\n**Working on:** ${"a long story. ".repeat(300)}\n`);
  assert.match(sync(saaz, "--remind"), /Now page too long: .* 4 lines and \d+ characters/);
  writeNow(`# Saaz, now\nUpdated: 2026-12-05\n${"- a line\n".repeat(45)}`);
  assert.match(sync(saaz, "--remind"), /Now page too long: .* 47 lines/);
  writeNow("# Saaz, now\n**Working on:** the cut\n");
  assert.match(sync(saaz, "--remind"), /Now page has no "Updated: YYYY-MM-DD" line/);
});

test("a day with commits and no line in the progress log says so", () => {
  bothJoin();
  const today = new Date().toLocaleDateString("en-CA");
  writeFileSync(join(saaz, ".ctx/progress.md"), `# Progress\n\n## ${today} Wed\n\n- **Aditya:** shipped a thing\n`);
  assert.doesNotMatch(sync(saaz, "--start", "--only", "notes"), /Progress log/);
  writeFileSync(join(saaz, "feature.txt"), "x\n");
  git(saaz, "add", "feature.txt");
  git(saaz, "commit", "--quiet", "--no-verify", "-m", "a feature");
  assert.match(sync(saaz, "--start", "--only", "notes"), new RegExp(`Progress log is missing saaz's lines for: ${today}`));
  append(saaz, "progress.md", "- **Saaz:** shipped a feature\n");
  assert.doesNotMatch(sync(saaz, "--start", "--only", "notes"), /Progress log/);
  assert.match(sync(saaz, "--remind"), /progress\.md/);
});

test("a person with no now page gets no warning", () => {
  bothJoin();
  assert.doesNotMatch(sync(aditya, "--remind"), /Now page/);
});

test("new notes from the other person say to close the asks they answer", () => {
  bothJoin();
  sync(saaz);
  append(aditya, "feed/aditya.md", "2026-12-05 decision: yes, remove it\n");
  sync(aditya);
  const out = sync(saaz);
  assert.match(out, /New shared notes from aditya\..*answers an open ask on .*now\/saaz\.md, delete that ask now/);
  assert.match(out, /yes, remove it/);
});
