import { query } from "./pool";

/**
 * A small table layer. The services describe what they want as filter and update
 * objects ({ status: "in-progress", "report.status": { $in: [...] } }, { $set, $inc });
 * this turns each one into a single SQL statement, so a conditional update is still
 * one atomic step. Only the operators the server uses are supported; anything else throws.
 */

type Kind = "text" | "uuid" | "int" | "float" | "bool" | "date" | "json" | "text[]" | "serial";

export interface TableSpec<Doc> {
  table: string;
  /** Document field → column and its type. `_id` is the primary key. */
  fields: Record<string, { column: string; kind: Kind }>;
  /** Fills in what a new row needs beyond what the caller gave. */
  defaults?: () => Record<string, unknown>;
  /** Tidies a JSON value on its way in: (field, path inside it, value) → value. */
  prepare?: (field: string, path: string[], value: unknown) => unknown;
  /** Turns a row's JSON back into what the code expects (dates, mostly). */
  revive?: (doc: Doc) => Doc;
  touch?: boolean;
}

type Filter = Record<string, unknown>;
type Update = Record<string, Record<string, unknown>>;
type Sort = Record<string, 1 | -1>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEGMENT = /^[A-Za-z0-9_]+$/;

/** True for an id that could name an interview. Anything else is "not found", never a database error. */
export const isValidId = (id: unknown): id is string => typeof id === "string" && UUID.test(id);

const isOperators = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !(value instanceof Date) && !Array.isArray(value) && Object.keys(value).some((k) => k.startsWith("$"));

class Sql {
  params: unknown[] = [];
  add(value: unknown, cast = ""): string {
    this.params.push(value);
    return `$${this.params.length}${cast}`;
  }
}

interface Ref {
  kind: Kind;
  /** The column, as `t."name"`. */
  column: string;
  name: string;
  field: string;
  /** Path inside a JSON column, or empty for the column itself. */
  path: string[];
}

const CASTS: Record<Kind, string> = { text: "::text", uuid: "::uuid", int: "::int", float: "::float8", bool: "::boolean", date: "::timestamptz", json: "::jsonb", "text[]": "::text[]", serial: "::bigint" };

function resolve<Doc>(spec: TableSpec<Doc>, key: string): Ref {
  const [field, ...path] = key.split(".") as [string, ...string[]];
  const found = spec.fields[field];
  if (!found) throw new Error(`${spec.table}: unknown field "${key}"`);
  if (path.length && found.kind !== "json") throw new Error(`${spec.table}: "${field}" has nothing inside it ("${key}")`);
  if (!path.every((p) => SEGMENT.test(p))) throw new Error(`${spec.table}: bad path "${key}"`);
  return { kind: found.kind, column: `t."${found.column}"`, name: found.column, field, path };
}

const pathLiteral = (path: string[]) => `'{${path.join(",")}}'`;

/** A value for a plain column, shaped so a bad one can never be an SQL error. */
function plain(ref: Ref, value: unknown): unknown {
  if (value !== null && typeof value === "object" && !(value instanceof Date) && !Array.isArray(value)) return String(value);
  return value;
}

function compare(sql: Sql, ref: Ref, op: string, value: unknown): string {
  const sign = { $lt: "<", $lte: "<=", $gt: ">", $gte: ">=" }[op];
  if (!sign) throw new Error(`Unsupported comparison ${op}`);
  if (!ref.path.length && ref.kind !== "json") return `${ref.column} ${sign} ${sql.add(plain(ref, value), CASTS[ref.kind])}`;
  const text = `(${ref.column} #>> ${pathLiteral(ref.path)})`;
  if (value instanceof Date) return `${text}::timestamptz ${sign} ${sql.add(value, "::timestamptz")}`;
  if (typeof value === "number") return `${text}::numeric ${sign} ${sql.add(value, "::numeric")}`;
  throw new Error(`Unsupported comparison value for ${ref.field}`);
}

function equals(sql: Sql, ref: Ref, value: unknown): string {
  const inJson = ref.path.length > 0 || ref.kind === "json";
  if (!inJson) {
    if (value === null || value === undefined) return `${ref.column} IS NULL`;
    const v = plain(ref, value);
    if ((ref.kind === "uuid" && !isValidId(v)) || (ref.kind === "serial" && !/^\d{1,18}$/.test(String(v)))) return "FALSE";
    return `${ref.column} = ${sql.add(v, CASTS[ref.kind])}`;
  }
  const json = ref.path.length ? `(${ref.column} #> ${pathLiteral(ref.path)})` : ref.column;
  if (value === null || value === undefined) return `(${json} IS NULL OR ${json} = 'null'::jsonb)`;
  return `${json} = ${sql.add(JSON.stringify(value), "::jsonb")}`;
}

function condition(sql: Sql, ref: Ref, cond: unknown): string {
  if (!isOperators(cond)) return equals(sql, ref, cond);
  const parts = Object.entries(cond).map(([op, value]) => {
    switch (op) {
      case "$in": {
        const values = value as unknown[];
        const any = values.filter((v) => v !== null).map((v) => equals(sql, ref, v));
        if (values.includes(null)) any.push(equals(sql, ref, null));
        return any.length ? `(${any.join(" OR ")})` : "FALSE";
      }
      case "$ne":
        return `NOT COALESCE(${equals(sql, ref, value)}, FALSE)`;
      case "$not":
        return `NOT COALESCE(${condition(sql, ref, value)}, FALSE)`;
      case "$type": {
        if (value !== "date") throw new Error("Only $type: date is supported");
        return ref.path.length ? `jsonb_typeof(${ref.column} #> ${pathLiteral(ref.path)}) = 'string'` : `${ref.column} IS NOT NULL`;
      }
      default:
        return compare(sql, ref, op, value);
    }
  });
  return parts.length === 1 ? parts[0]! : `(${parts.join(" AND ")})`;
}

function where<Doc>(spec: TableSpec<Doc>, sql: Sql, filter: Filter): string {
  const parts = Object.entries(filter).map(([key, cond]) => {
    if (key === "$or") return `(${(cond as Filter[]).map((f) => where(spec, sql, f)).join(" OR ")})`;
    if (key.startsWith("$")) throw new Error(`Unsupported filter ${key}`);
    return condition(sql, resolve(spec, key), cond);
  });
  return parts.length ? parts.join(" AND ") : "TRUE";
}

function assignments<Doc>(spec: TableSpec<Doc>, sql: Sql, update: Update): string {
  const set = new Map<string, string>();
  const current = (ref: Ref) => set.get(ref.name) ?? ref.column;
  const prepare = (ref: Ref, value: unknown) => (spec.prepare ? spec.prepare(ref.field, ref.path, value) : value);
  const inside = (ref: Ref, value: string) => `jsonb_set(${current(ref)}, ${pathLiteral(ref.path)}, ${value}, true)`;
  const at = (ref: Ref) => `(${current(ref)} #> ${pathLiteral(ref.path)})`;
  const number = (ref: Ref) => (ref.path.length ? `COALESCE((${current(ref)} #>> ${pathLiteral(ref.path)})::numeric, 0)` : `COALESCE(${current(ref)}, 0)`);
  const put = (ref: Ref, numeric: string) => set.set(ref.name, ref.path.length ? inside(ref, `to_jsonb(${numeric})`) : numeric);

  for (const [op, changes] of Object.entries(update)) {
    for (const [key, raw] of Object.entries(changes)) {
      const ref = resolve(spec, key);
      const value = raw === undefined ? null : raw;
      switch (op) {
        case "$set":
          if (ref.path.length) set.set(ref.name, inside(ref, sql.add(JSON.stringify(prepare(ref, value)), "::jsonb")));
          else if (ref.kind === "json") set.set(ref.name, value === null ? "NULL" : sql.add(JSON.stringify(prepare(ref, value)), "::jsonb"));
          else set.set(ref.name, value === null ? "NULL" : sql.add(plain(ref, value), CASTS[ref.kind]));
          break;
        case "$inc":
          put(ref, `${number(ref)} + ${sql.add(value, "::numeric")}`);
          break;
        case "$max": {
          const p = sql.add(value, "::numeric");
          put(ref, `GREATEST(${ref.path.length ? `COALESCE((${current(ref)} #>> ${pathLiteral(ref.path)})::numeric, ${p})` : `COALESCE(${current(ref)}, ${p})`}, ${p})`);
          break;
        }
        case "$push": {
          const each = isOperators(value) ? (value.$each as unknown[]) : [value];
          const slice = isOperators(value) ? (value.$slice as number | undefined) : undefined;
          const list = ref.path.length ? `COALESCE(${at(ref)}, '[]'::jsonb)` : `COALESCE(${current(ref)}, '[]'::jsonb)`;
          let next = `${list} || ${sql.add(JSON.stringify(each.map((item) => prepare(ref, item))), "::jsonb")}`;
          if (slice !== undefined) {
            if (!(slice < 0)) throw new Error("Only a negative $slice (keep the last few) is supported");
            next = `(SELECT COALESCE(jsonb_agg(e ORDER BY o), '[]'::jsonb) FROM (SELECT e, o FROM jsonb_array_elements(${next}) WITH ORDINALITY AS x(e, o) ORDER BY o DESC LIMIT ${Math.trunc(-slice)}) kept)`;
          }
          set.set(ref.name, ref.path.length ? inside(ref, next) : next);
          break;
        }
        case "$addToSet": {
          const list = `COALESCE(${at(ref)}, '[]'::jsonb)`;
          const item = sql.add(JSON.stringify([value]), "::jsonb");
          set.set(ref.name, inside(ref, `CASE WHEN ${list} @> ${item} THEN ${list} ELSE ${list} || ${item} END`));
          break;
        }
        default:
          throw new Error(`Unsupported update ${op}`);
      }
    }
  }
  if (spec.touch) set.set("updated_at", "now()");
  if (!set.size) throw new Error(`${spec.table}: empty update`);
  return [...set].map(([column, value]) => `"${column}" = ${value}`).join(", ");
}

function order<Doc>(spec: TableSpec<Doc>, sort: Sort | undefined): string {
  if (!sort || !Object.keys(sort).length) return "";
  return ` ORDER BY ${Object.entries(sort).map(([key, dir]) => `${resolve(spec, key).column} ${dir === -1 ? "DESC" : "ASC"}`).join(", ")}`;
}

/** A read that can still be given a sort and a limit before it runs. */
export class Query<T> implements Promise<T> {
  readonly [Symbol.toStringTag] = "Query";
  private sorted?: Sort;
  private limited?: number;
  constructor(private readonly run: (sort?: Sort, limit?: number) => Promise<unknown>) {}
  sort(sort: Sort): this {
    this.sorted = sort;
    return this;
  }
  limit(limit: number): this {
    this.limited = limit;
    return this;
  }
  /** Rows are already plain objects; this only names their type. */
  lean<U = T>(): Query<U> {
    return this as unknown as Query<U>;
  }
  then<A = T, B = never>(onOk?: ((value: T) => A | PromiseLike<A>) | null, onError?: ((reason: unknown) => B | PromiseLike<B>) | null): Promise<A | B> {
    return (this.run(this.sorted, this.limited) as Promise<T>).then(onOk, onError);
  }
  catch<B = never>(onError?: ((reason: unknown) => B | PromiseLike<B>) | null): Promise<T | B> {
    return this.then(undefined, onError);
  }
  finally(onDone?: (() => void) | null): Promise<T> {
    return this.then().finally(onDone);
  }
}

export interface UpdateOptions {
  /** Which copy to hand back: before the change (the default) or after it. */
  returnDocument?: "before" | "after";
  lean?: boolean;
}

export function defineTable<Doc extends { _id: string }>(spec: TableSpec<Doc>) {
  const byColumn = new Map(Object.entries(spec.fields).map(([field, f]) => [f.column, { field, kind: f.kind }]));
  const from = `"${spec.table}" AS t`;

  const toDoc = (row: Record<string, unknown>): Doc => {
    const doc: Record<string, unknown> = {};
    for (const [column, value] of Object.entries(row)) {
      const known = byColumn.get(column);
      if (!known) continue;
      doc[known.field] = known.kind === "uuid" || known.kind === "serial" ? String(value) : known.kind === "float" ? Number(value) : value;
    }
    return spec.revive ? spec.revive(doc as Doc) : (doc as Doc);
  };

  const select = async (filter: Filter, sort?: Sort, limit?: number): Promise<Doc[]> => {
    const sql = new Sql();
    const text = `SELECT t.* FROM ${from} WHERE ${where(spec, sql, filter)}${order(spec, sort)}${limit ? ` LIMIT ${Math.trunc(limit)}` : ""}`;
    return (await query(text, sql.params)).rows.map(toDoc);
  };

  const change = async (filter: Filter, update: Update, many: boolean, returning: "before" | "after") => {
    const sql = new Sql();
    const set = assignments(spec, sql, update);
    // Picking the rows with FOR UPDATE makes "change it only if it still looks like this" safe when two requests race.
    const text = `WITH old AS (SELECT t.* FROM ${from} WHERE ${where(spec, sql, filter)}${many ? "" : " LIMIT 1"} FOR UPDATE)
      UPDATE ${from} SET ${set} FROM old WHERE t."id" = old."id" RETURNING ${returning === "after" ? "t" : "old"}.*`;
    return (await query(text, sql.params)).rows.map(toDoc);
  };

  const insert = async (input: Record<string, unknown>): Promise<Doc> => {
    const values = { ...(spec.defaults?.() ?? {}), ...input };
    const sql = new Sql();
    const columns: string[] = [];
    const places: string[] = [];
    for (const [key, raw] of Object.entries(values)) {
      if (raw === undefined) continue;
      const ref = resolve(spec, key);
      columns.push(`"${ref.name}"`);
      const value = ref.kind === "json" && spec.prepare ? spec.prepare(ref.field, [], raw) : raw;
      places.push(value === null ? "NULL" : ref.kind === "json" ? sql.add(JSON.stringify(value), "::jsonb") : sql.add(plain(ref, value), CASTS[ref.kind]));
    }
    const row = (await query(`INSERT INTO "${spec.table}" (${columns.join(", ")}) VALUES (${places.join(", ")}) RETURNING *`, sql.params)).rows[0]!;
    return toDoc(row);
  };

  type Created = Doc & { toObject(): Doc };
  const withObject = (doc: Doc) => Object.defineProperty(doc, "toObject", { value: () => doc, enumerable: false }) as Created;
  function create(input: object[]): Promise<Created[]>;
  function create(input: object): Promise<Created>;
  async function create(input: object | object[]): Promise<Created | Created[]> {
    if (Array.isArray(input)) return Promise.all(input.map(async (one) => withObject(await insert(one as Record<string, unknown>))));
    return withObject(await insert(input as Record<string, unknown>));
  }

  return {
    create,
    find: (filter: Filter = {}) => new Query<Doc[]>((sort, limit) => select(filter, sort, limit)),
    findOne: (filter: Filter = {}) => new Query<Doc | null>(async (sort) => (await select(filter, sort, 1))[0] ?? null),
    findById: (id: unknown) => new Query<Doc | null>(async () => (await select({ _id: id }, undefined, 1))[0] ?? null),
    findOneAndUpdate: (filter: Filter, update: Update, options: UpdateOptions = {}) =>
      new Query<Doc | null>(async () => (await change(filter, update, false, options.returnDocument ?? "before"))[0] ?? null),
    async updateOne(filter: Filter, update: Update) {
      const changed = (await change(filter, update, false, "after")).length;
      return { matchedCount: changed, modifiedCount: changed };
    },
    async updateMany(filter: Filter, update: Update) {
      const changed = (await change(filter, update, true, "after")).length;
      return { matchedCount: changed, modifiedCount: changed };
    },
    async deleteOne(filter: Filter) {
      const sql = new Sql();
      const text = `DELETE FROM ${from} WHERE t."id" IN (SELECT t."id" FROM ${from} WHERE ${where(spec, sql, filter)} LIMIT 1)`;
      return { deletedCount: (await query(text, sql.params)).rowCount ?? 0 };
    },
    async deleteMany(filter: Filter = {}) {
      const sql = new Sql();
      return { deletedCount: (await query(`DELETE FROM ${from} WHERE ${where(spec, sql, filter)}`, sql.params)).rowCount ?? 0 };
    },
    async countDocuments(filter: Filter = {}): Promise<number> {
      const sql = new Sql();
      return Number((await query(`SELECT count(*) AS n FROM ${from} WHERE ${where(spec, sql, filter)}`, sql.params)).rows[0]!.n);
    },
    async exists(filter: Filter): Promise<boolean> {
      return (await select(filter, undefined, 1)).length > 0;
    },
    async distinct(field: string, filter: Filter = {}): Promise<unknown[]> {
      const sql = new Sql();
      const column = resolve(spec, field).column;
      return (await query(`SELECT DISTINCT ${column} AS v FROM ${from} WHERE ${where(spec, sql, filter)}`, sql.params)).rows.map((r) => r.v);
    },
  };
}
