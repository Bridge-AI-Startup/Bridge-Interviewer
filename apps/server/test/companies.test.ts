import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listedProblems } from "../src/problems";
import { companiesFor, COMPANY_STYLES } from "../src/problems/companies";
import type { StoredProblem } from "../src/problems/stored";

const folder = new URL("../../../data/problems/generated/", import.meta.url);
const stored = readdirSync(folder).map((file) => (JSON.parse(readFileSync(new URL(file, folder), "utf8")) as { problem: StoredProblem }).problem);
const all = [...listedProblems(), ...stored.map((p) => ({ id: p._id, topics: p.topics, kind: p.kind }))];

describe("company styles", () => {
  it("gives every problem two to four different companies from the list, the same each time", () => {
    for (const problem of all) {
      const companies = companiesFor(problem);
      expect(companies.length, problem.id).toBeGreaterThanOrEqual(2);
      expect(companies.length, problem.id).toBeLessThanOrEqual(4);
      expect(new Set(companies).size).toBe(companies.length);
      expect(companies.every((c) => c in COMPANY_STYLES), problem.id).toBe(true);
      expect(companiesFor(problem)).toEqual(companies);
    }
  });

  it("gives every company enough problems to filter by, and none a majority", () => {
    const counts = Object.fromEntries(Object.keys(COMPANY_STYLES).map((c) => [c, all.filter((p) => companiesFor(p).includes(c)).length]));
    for (const [company, count] of Object.entries(counts)) {
      expect(count, `${company} in ${JSON.stringify(counts)}`).toBeGreaterThanOrEqual(10);
      expect(count, `${company} in ${JSON.stringify(counts)}`).toBeLessThan(all.length / 2.5);
    }
  });
});
