import vm from "node:vm";
import type { Compare } from "../problems";

/** Stable JSON: object keys sorted, -0 written as 0. */
export function canonical(value: unknown): string {
  return JSON.stringify(normalize(value));
}

function normalize(value: unknown): unknown {
  if (typeof value === "number") return Object.is(value, -0) ? 0 : value;
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((k) => [k, normalize((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

function sortedByCanonical(items: unknown[]): unknown[] {
  return [...items].map((v) => [canonical(v), v] as const).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, v]) => v);
}

const TOLERANCE = 1e-5;
function close(expected: unknown, actual: unknown, unit: number): boolean {
  if (typeof expected === "number" && typeof actual === "number") {
    return Math.abs(expected - actual) <= Math.max(unit, TOLERANCE * Math.max(1, Math.abs(expected)));
  }
  if (Array.isArray(expected) && Array.isArray(actual)) return expected.length === actual.length && expected.every((e, i) => close(e, actual[i], unit));
  return canonical(expected) === canonical(actual);
}

/**
 * Runs a part's own checker: code we wrote and saved, never the candidate's. Values go in as
 * JSON text, and a checker that throws or takes too long on a strange answer means "wrong".
 */
export function checkAnswer(checker: string, args: unknown[], expected: unknown, actual: unknown): boolean {
  const context = vm.createContext(Object.assign(Object.create(null), { json: JSON.stringify([args, expected, actual ?? null]) }), {
    codeGeneration: { strings: false, wasm: false },
  });
  try {
    return vm.runInContext(`${checker}\n;check(...JSON.parse(json)) === true`, context, { timeout: 1000 }) === true;
  } catch {
    return false;
  }
}

/** `places`: how many decimals the answer is rounded to. "approx" then allows one unit in the last one, since a value on a rounding edge can go either way. */
export function matches(compare: Compare, expected: unknown, actual: unknown, places?: number): boolean {
  switch (compare) {
    case "exact":
      return canonical(expected) === canonical(actual);
    case "approx":
      // The extra 1% covers how computers store decimals: 0.1235 - 0.1234 comes out just above 0.0001.
      return close(expected, actual, places === undefined ? 0 : 1.01 * 10 ** -places);
    case "checker":
      throw new Error("Use checkAnswer for a part with its own checker");
    case "unordered":
      return Array.isArray(actual) && Array.isArray(expected) && canonical(sortedByCanonical(expected)) === canonical(sortedByCanonical(actual));
    case "unordered-groups": {
      if (!Array.isArray(actual) || !Array.isArray(expected)) return false;
      if (!actual.every(Array.isArray)) return false;
      const norm = (groups: unknown[][]) => canonical(sortedByCanonical(groups.map((g) => sortedByCanonical(g))));
      return norm(expected as unknown[][]) === norm(actual as unknown[][]);
    }
  }
}
