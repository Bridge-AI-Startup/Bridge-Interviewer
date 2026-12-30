import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config";

describe("loadConfig", () => {
  it("runs locally with no settings", () => {
    const config = loadConfig({ NODE_ENV: "development" });
    expect(config.DATABASE_URL).toBe("postgresql://127.0.0.1:5432/interviewer");
    expect(config.SUPABASE_URL).toBeUndefined();
  });

  it("keeps recording off unless it is turned on", () => {
    expect(loadConfig({}).RECORDING_ENABLED).toBe(false);
    expect(loadConfig({ RECORDING_ENABLED: "false" }).RECORDING_ENABLED).toBe(false);
    expect(loadConfig({ RECORDING_ENABLED: "true" }).RECORDING_ENABLED).toBe(true);
  });

  it("limits interviews per day in production, but not in development", () => {
    expect(loadConfig({}).INTERVIEWS_PER_DAY).toBe(1000);
    const production = { NODE_ENV: "production", DATABASE_URL: "postgresql://db/x", SUPABASE_URL: "https://ref.supabase.co", E2B_API_KEY: "k", SIGNING_SECRET: "s".repeat(32) };
    expect(loadConfig(production).INTERVIEWS_PER_DAY).toBe(3);
  });

  it("requires real settings in production", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(/DATABASE_URL/);
  });

  it("refuses to run in production with no sign-in", () => {
    expect(() => loadConfig({ NODE_ENV: "production", DATABASE_URL: "postgresql://db/x", E2B_API_KEY: "k", SIGNING_SECRET: "s".repeat(32) })).toThrow(/SUPABASE_URL/);
  });
});
