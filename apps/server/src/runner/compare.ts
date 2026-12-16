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

export function matches(compare: Compare, expected: unknown, actual: unknown): boolean {
  switch (compare) {
    case "exact":
      return canonical(expected) === canonical(actual);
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
