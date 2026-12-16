// Fails if a context file is over its line limit or has a broken local link.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const LIMITS = {
  "AGENTS.md": 60,
  "CLAUDE.md": 5,
  "context/README.md": 120,
  "context/product.md": 100,
  "context/architecture.md": 200,
  "context/bridge-reuse.md": 120,
  "context/decisions/": 40,
  "context/status/": 40,
  "context/plans/": 150,
  "context/prompts/": 250,
};

const contextFiles = readdirSync(join(root, "context"), {
  recursive: true,
  withFileTypes: true,
})
  .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
  .map((entry) =>
    relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"),
  );

const problems = [];

for (const file of ["AGENTS.md", "CLAUDE.md", ...contextFiles]) {
  const text = readFileSync(join(root, file), "utf8");

  const limit = LIMITS[file] ?? LIMITS[`${dirname(file)}/`];
  const lines = text.trimEnd().split("\n").length;
  if (limit === undefined) {
    problems.push(`${file}: unexpected location, see context/README.md`);
  } else if (lines > limit) {
    problems.push(`${file}: ${lines} lines, limit is ${limit}`);
  }

  if (
    file.startsWith("context/decisions/") &&
    !/\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/.test(file)
  ) {
    problems.push(`${file}: name must look like YYYY-MM-DD-short-name.md`);
  }

  if (/^(<{7}|>{7})/m.test(text)) {
    problems.push(`${file}: unresolved merge conflict`);
  }

  for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^([a-z]+:|#)/i.test(target)) continue;
    const path = resolve(root, dirname(file), target.split("#")[0]);
    if (!existsSync(path)) problems.push(`${file}: broken link to ${target}`);
  }
}

if (problems.length > 0) {
  console.error(`Context check failed:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`Context check passed (${contextFiles.length} files).`);
