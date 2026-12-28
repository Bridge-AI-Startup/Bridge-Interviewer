/**
 * Checks on a custom test's input: what a part's statement promises about it.
 * The reference solution trusts those promises, so an input that breaks one
 * would get a misleading "right answer". Each returns what's wrong, or null.
 */
export type Accepts = (value: unknown) => string | null;

const INT32 = 2 ** 31;
const show = (n: number) => n.toLocaleString("en-US");

export const integer =
  (min = -INT32, max = INT32 - 1): Accepts =>
  (value) => {
    if (!Number.isSafeInteger(value)) return "must be a whole number";
    return (value as number) < min || (value as number) > max ? `must be from ${show(min)} to ${show(max)}` : null;
  };

const list =
  (item: Accepts, minLength: number, maxLength: number, what: string): Accepts =>
  (value) => {
    if (!Array.isArray(value)) return `must be a list of ${what}`;
    if (value.length < minLength) return `needs at least ${minLength} ${minLength === 1 ? "item" : "items"}`;
    if (value.length > maxLength) return `can have at most ${show(maxLength)} items`;
    for (const [i, entry] of value.entries()) {
      const wrong = item(entry);
      if (wrong) return `item ${i + 1} ${wrong}`;
    }
    return null;
  };

export const integers = (minLength = 0, min?: number, max?: number): Accepts => list(integer(min, max), minLength, 100_000, "whole numbers");

export const text =
  (allowed: RegExp, what: string, maxLength = 100_000): Accepts =>
  (value) => {
    if (typeof value !== "string") return "must be text in quotes";
    if (value.length > maxLength) return `can have at most ${show(maxLength)} characters`;
    return allowed.test(value) ? null : `can only contain ${what}`;
  };
export const lowercase = text(/^[a-z]*$/, "lowercase letters");
export const letters = text(/^[a-zA-Z]*$/, "letters");
export const printable = text(/^[ -~]*$/, "printable ASCII characters");
export const brackets = text(/^[()[\]{}]*$/, "the characters ( ) [ ] { }");
export const words = list(text(/^[a-z]*$/, "lowercase letters", 20), 0, 10_000, "words");

export const bookings = list(
  (value) => {
    if (!Array.isArray(value) || value.length !== 2) return "must be a [start, end] pair";
    const wrong = value.map(integer(0, 1e9)).find(Boolean);
    if (wrong) return wrong;
    return value[0] > value[1] ? "has a start after its end" : null;
  },
  0,
  20_000,
  "[start, end] pairs",
);

/** The check for a stored problem's Python type, such as List[List[int]]. Its other rules run in the sandbox. */
export function ofType(type: string): Accepts {
  const inner = /^List\[(.+)\]$/.exec(type)?.[1];
  if (inner) return list(ofType(inner), 0, 100_000, "values");
  const optional = /^Optional\[(.+)\]$/.exec(type)?.[1];
  if (optional) {
    const check = ofType(optional);
    return (value) => (value === null ? null : check(value));
  }
  switch (type) {
    // Its shape is left to the problem's own rules.
    case "any":
      return () => null;
    case "int":
      return integer(Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
    case "float":
      return (value) => (Number.isFinite(value) ? null : "must be a number");
    case "bool":
      return (value) => (typeof value === "boolean" ? null : "must be true or false");
    case "str":
      return (value) => (typeof value === "string" ? null : "must be text in quotes");
    default:
      throw new Error(`No input check for type ${type}`);
  }
}

export const windowFits = (nums: number[], k: number) => (k > nums.length ? "k can't be larger than the length of nums." : null);
export const productsFit = (products: number[]) => (products.every((n) => n >= -INT32 && n < INT32) ? null : "Every product must fit in a 32-bit signed integer. Use fewer or smaller numbers.");
export function onePair(nums: number[], target: number): string | null {
  const seen = new Map<number, number>();
  let pairs = 0;
  for (const n of nums) {
    pairs += seen.get(target - n) ?? 0;
    seen.set(n, (seen.get(n) ?? 0) + 1);
  }
  return pairs === 1 ? null : `Exactly one pair must add up to target. Here ${pairs === 0 ? "none does" : `${pairs} do`}.`;
}
