/**
 * Java and C++ need types that Python and JavaScript starters never wrote down. This works
 * them out for one part of a stored problem, from every test input and answer it has, and
 * writes the starter code. Their test runners read the types back from the candidate's own
 * function, so a part needs no driver code in these languages.
 *
 * Not every part can be done this way: one that builds its own classes, or whose tests call
 * the code in some custom way, is left to Python and JavaScript.
 */
import type { StoredPart } from "./stored";
import type { TestCase } from "./types";

type Simple = "unknown" | "int" | "long" | "double" | "bool" | "string" | "tree" | "node" | "void";
export type Type = { k: Simple } | { k: "list"; of: Type };

export interface Signature {
  name: string;
  params: { name: string; type: Type }[];
  returns: Type;
  /** The answer is a nested list whose rows all have the same length in every test. */
  grid: boolean;
  /** With a function that returns nothing: the argument that holds the answer afterwards. */
  returnsArg?: number;
}

export type Typed = { signature: Signature; starter: { java: string; cpp: string }; driver?: string } | { unsupported: string };

class Unsupported extends Error {}
const no = (why: string): never => {
  throw new Unsupported(why);
};

const INT_MAX = 2147483647;

function typeOf(value: unknown): Type {
  if (value === null || value === undefined) return no("a value can be null");
  if (typeof value === "boolean") return { k: "bool" };
  if (typeof value === "string") return { k: "string" };
  if (typeof value === "number") {
    if (!Number.isInteger(value)) return { k: "double" };
    if (!Number.isSafeInteger(value)) return no("a number is too large for a long");
    return { k: Math.abs(value) <= INT_MAX ? "int" : "long" };
  }
  if (Array.isArray(value)) return { k: "list", of: value.map(typeOf).reduce(merge, { k: "unknown" }) };
  return no("a value is an object");
}

const NUMBERS: Simple[] = ["int", "long", "double"];

function merge(a: Type, b: Type): Type {
  if (a.k === "unknown") return b;
  if (b.k === "unknown") return a;
  if (a.k === "list" && b.k === "list") return { k: "list", of: merge(a.of, b.of) };
  if (a.k === b.k) return a;
  if (NUMBERS.includes(a.k as Simple) && NUMBERS.includes(b.k as Simple)) return { k: NUMBERS[Math.max(NUMBERS.indexOf(a.k as Simple), NUMBERS.indexOf(b.k as Simple))]! };
  return no(`values of different kinds share a place (${a.k} and ${b.k})`);
}

/** What the importer wrote for a parameter, such as List[List[int]]: used where the tests only have empty lists. */
function hinted(text: string): Type {
  const list = /^List\[(.*)\]$/.exec(text.trim());
  if (list) return { k: "list", of: hinted(list[1]!) };
  const simple: Record<string, Simple> = { int: "int", str: "string", bool: "bool", float: "double" };
  return { k: simple[text.trim()] ?? "unknown" };
}

/** Fills what no test showed with the hint, and with int where there is no hint either. */
function settle(type: Type, hint: Type = { k: "unknown" }): Type {
  if (type.k === "unknown") return hint.k === "unknown" ? { k: "int" } : settle(hint);
  if (type.k === "list") return { k: "list", of: settle(type.of, hint.k === "list" ? hint.of : { k: "unknown" }) };
  return type;
}

const isGrid = (values: unknown[]): boolean =>
  values.every((v) => Array.isArray(v) && v.every((row) => Array.isArray(row) && row.length === (v[0] as unknown[]).length)) && values.some((v) => (v as unknown[]).length > 0);

// ---- Reading a JavaScript driver ----

type Wrap = "tree" | "node" | null;
interface Plan {
  call: { index: number; wrap: Wrap }[];
  returns: Wrap;
  returnsArg?: number;
}

const NAME = String.raw`[A-Za-z_$][\w$]*`;

/** The few shapes most drivers have: call the function on the arguments, building or reading trees and lists on the way. */
function readDriver(source: string, functionName: string, argCount: number): Plan {
  const flat = source.replace(/\s+/g, " ").trim();
  const body = new RegExp(String.raw`^function drive\(args\) \{ (.*) \}$`).exec(flat)?.[1];
  if (!body) return no("its tests call the code in a custom way");
  const names = new Map<string, { index: number; wrap: Wrap }>();
  const source_ = (text: string): { index: number; wrap: Wrap } | null => {
    const direct = /^args\[(\d+)\]$/.exec(text);
    if (direct) return { index: Number(direct[1]), wrap: null };
    return names.get(text) ?? null;
  };
  const value = (text: string): { index: number; wrap: Wrap } | null => {
    const made = /^to(Tree|List)\((.+)\)$/.exec(text);
    if (made) {
      const from = source_(made[2]!);
      return from && !from.wrap ? { index: from.index, wrap: made[1] === "Tree" ? "tree" : "node" } : null;
    }
    const copied = /^(.+?)(?:\.slice\(\)|\.map\(\(?\w+\)? => \w+\.slice\(\)\))$/.exec(text) ?? /^structuredClone\((.+)\)$/.exec(text);
    return source_(copied ? copied[1]! : text);
  };

  const statements = body.split(/; ?/).filter(Boolean);
  const last = statements.pop()!;
  let called: string | null = null;
  for (const statement of statements) {
    const all = new RegExp(String.raw`^const \[((?:${NAME}(?:, )?)+)\] = args$`).exec(statement);
    if (all) {
      all[1]!.split(", ").forEach((name, index) => names.set(name, { index, wrap: null }));
      continue;
    }
    const one = new RegExp(String.raw`^(?:const|let) (${NAME}) = (.+)$`).exec(statement);
    const from = one && value(one[2]!);
    if (one && from) {
      names.set(one[1]!, from);
      continue;
    }
    if (called === null && statement.startsWith(`${functionName}(`) && statement.endsWith(")")) {
      called = statement;
      continue;
    }
    return no("its tests call the code in a custom way");
  }

  const readCall = (text: string): Plan["call"] => {
    const inside = new RegExp(String.raw`^${functionName}\((.*)\)$`).exec(text)?.[1];
    if (inside === undefined) return no("its tests call the code in a custom way");
    if (inside.trim() === "") return [];
    // Commas inside toTree(...) never happen: each takes one name.
    return inside.split(", ").flatMap((arg) => {
      if (arg === "...args") return Array.from({ length: argCount }, (_, index) => ({ index, wrap: null as Wrap }));
      return [value(arg) ?? no("its tests call the code in a custom way")];
    });
  };

  const returned = /^return (.+)$/.exec(last)?.[1];
  if (!returned) return no("its tests call the code in a custom way");
  if (called) {
    const holds = source_(returned);
    if (!holds) return no("its tests call the code in a custom way");
    return { call: readCall(called), returns: null, returnsArg: holds.index };
  }
  const read = /^from(Tree|List)\((.+)\)$/.exec(returned);
  return { call: readCall(read ? read[2]! : returned), returns: read ? (read[1] === "Tree" ? "tree" : "node") : null };
}

// ---- Names ----

const RESERVED = new Set(
  "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record auto bool delete explicit export extern friend inline namespace operator register signed sizeof struct template typedef typename union unsigned using virtual and or not xor string vector list map set queue stack array pair".split(
    " ",
  ),
);
const safeName = (name: string) => (RESERVED.has(name) || !/^[A-Za-z_]\w*$/.test(name) ? `${name.replace(/\W/g, "_")}_` : name);

// ---- Writing types ----

const JAVA: Record<string, string> = { int: "int", long: "long", double: "double", bool: "boolean", string: "String", tree: "TreeNode", node: "ListNode", void: "void" };
const JAVA_BOXED: Record<string, string> = { int: "Integer", long: "Long", double: "Double", bool: "Boolean", string: "String", tree: "TreeNode", node: "ListNode" };
const CPP: Record<string, string> = { int: "int", long: "long long", double: "double", bool: "bool", string: "string", tree: "TreeNode*", node: "ListNode*", void: "void" };

const javaArray = (type: Type): string => (type.k === "list" ? `${javaArray(type.of)}[]` : JAVA[type.k]!);
const javaList = (type: Type): string => (type.k === "list" ? `List<${javaList(type.of)}>` : JAVA_BOXED[type.k]!);
const depth = (type: Type): number => (type.k === "list" ? 1 + depth(type.of) : 0);
const leaf = (type: Type): Type => (type.k === "list" ? leaf(type.of) : type);

/** Arrays for what has a fixed shape, lists for what a solution builds up: rows of different lengths, and lists of text. */
function javaReturn(type: Type, grid: boolean): string {
  if (type.k !== "list") return JAVA[type.k]!;
  if (depth(type) === 1) return leaf(type).k === "string" ? javaList(type) : javaArray(type);
  return grid && depth(type) === 2 ? javaArray(type) : javaList(type);
}

const cppType = (type: Type): string => (type.k === "list" ? `vector<${cppType(type.of)}>` : CPP[type.k]!);
const cppParam = (type: Type): string => (type.k === "list" ? `${cppType(type)}&` : cppType(type));

const uses = (signature: Signature, k: Simple) => [signature.returns, ...signature.params.map((p) => p.type)].some((t) => leaf(t).k === k);

function javaStarter(s: Signature): string {
  const notes = [
    ...(uses(s, "tree") ? [" * class TreeNode { int val; TreeNode left; TreeNode right; TreeNode(int val) }"] : []),
    ...(uses(s, "node") ? [" * class ListNode { int val; ListNode next; ListNode(int val) }"] : []),
  ];
  const header = notes.length ? `/**\n * Already defined for you:\n${notes.join("\n")}\n */\n` : "";
  const params = s.params.map((p) => `${javaArray(p.type)} ${p.name}`).join(", ");
  return `${header}class Solution {\n    public ${javaReturn(s.returns, s.grid)} ${s.name}(${params}) {\n        \n    }\n}\n`;
}

function cppStarter(s: Signature): string {
  const notes = [
    ...(uses(s, "tree") ? [" * struct TreeNode { int val; TreeNode *left; TreeNode *right; TreeNode(int x); };"] : []),
    ...(uses(s, "node") ? [" * struct ListNode { int val; ListNode *next; ListNode(int x); };"] : []),
  ];
  const header = notes.length ? `/**\n * Already defined for you:\n${notes.join("\n")}\n */\n` : "";
  const params = s.params.map((p) => `${cppParam(p.type)} ${p.name}`).join(", ");
  return `${header}${cppType(s.returns)} ${s.name}(${params}) {\n    \n}\n`;
}

/** The starter with a body that compiles and returns nothing useful. Only for checking that the types fit the tests. */
export function withEmptyAnswer(starter: string, language: "java" | "cpp", signature: Signature): string {
  const k = signature.returns.k;
  const java = k === "void" ? "" : k === "bool" ? "return false;" : k === "int" || k === "long" || k === "double" ? "return 0;" : "return null;";
  return starter.replace("{\n        \n    }", `{\n        ${java}\n    }`).replace("{\n    \n}", `{\n    ${language === "cpp" && k !== "void" ? "return {};" : ""}\n}`);
}

/** The Java and C++ starter for one part, or why it can't have one. `tests` are its hidden tests. */
export type TypedInput = Pick<StoredPart, "params" | "functionName" | "examples" | "compare" | "starter" | "driver">;

export function typedStarter(part: TypedInput, tests: TestCase[]): Typed {
  try {
    const cases: TestCase[] = [...part.examples, ...tests];
    if (cases.length === 0) return no("it has no tests");
    if (part.functionName === "_") return no("it isn't a function");
    const argCount = part.params.length;
    const plan: Plan = part.driver?.javascript ? readDriver(part.driver.javascript, part.functionName, argCount) : { call: part.params.map((_, index) => ({ index, wrap: null })), returns: null };
    if (part.driver && !part.driver.javascript) return no("it has no JavaScript driver to read");

    const written = new RegExp(String.raw`function ${part.functionName}\(([^)]*)\)`).exec(part.starter?.javascript ?? "")?.[1];
    const writtenNames = written?.split(",").map((n) => n.trim()).filter(Boolean) ?? [];
    const params = plan.call.map(({ index, wrap }, position) => {
      const stored = part.params[index] ?? no("its tests pass an argument the problem doesn't name");
      const type: Type = wrap ? { k: wrap } : settle(cases.map((c) => typeOf(c.args[index])).reduce(merge, { k: "unknown" }), hinted(stored.type));
      return { name: safeName(writtenNames.length === plan.call.length ? writtenNames[position]! : stored.name), type };
    });
    if (new Set(params.map((p) => p.name)).size !== params.length) return no("two parameters share a name");

    const answers = cases.map((c) => c.expected);
    let returns: Type;
    if (plan.returnsArg !== undefined) returns = { k: "void" };
    else if (plan.returns) returns = { k: plan.returns };
    else {
      returns = settle(answers.map(typeOf).reduce(merge, { k: "unknown" }));
      // Decimal answers are compared loosely, and a test may happen to have only whole ones.
      if (part.compare === "approx" && (returns.k === "int" || returns.k === "long")) returns = { k: "double" };
    }
    // The answer is read back from this parameter, which must be one the function was given.
    const returnsArg = plan.returnsArg === undefined ? undefined : plan.call.findIndex((c) => c.index === plan.returnsArg);
    if (returnsArg === -1) return no("its tests read the answer from something the function isn't given");

    const signature: Signature = { name: part.functionName, params, returns, grid: returns.k === "list" && isGrid(answers), ...(returnsArg === undefined ? {} : { returnsArg }) };
    return {
      signature,
      starter: { java: javaStarter(signature), cpp: cppStarter(signature) },
      ...(returnsArg ? { driver: JSON.stringify({ returnsArg }) } : {}),
    };
  } catch (error) {
    if (error instanceof Unsupported) return { unsupported: error.message };
    throw error;
  }
}

/**
 * Adds the Java and C++ starters to a finished problem, when every part of it can have them,
 * and takes old ones away when not. Returns why it couldn't, or null.
 */
export function addTypedStarters({ problem, tests }: { problem: { kind?: string; parts: StoredPart[] }; tests: TestCase[][] }): string | null {
  const typed = (problem.kind ?? "algorithm") === "algorithm" ? problem.parts.map((part, i) => typedStarter(part, tests[i] ?? [])) : [{ unsupported: "it isn't an algorithm problem" }];
  const failed = typed.find((t): t is { unsupported: string } => "unsupported" in t);
  problem.parts.forEach((part, i) => {
    const one = typed[i];
    for (const language of ["java", "cpp"] as const) {
      delete part.starter?.[language];
      delete part.driver?.[language];
      if (failed || !one || "unsupported" in one) continue;
      part.starter = { ...part.starter, [language]: one.starter[language] };
      if (one.driver && part.driver) part.driver[language] = one.driver;
    }
  });
  return failed?.unsupported ?? null;
}
