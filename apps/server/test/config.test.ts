import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config";

describe("loadConfig", () => {
  it("runs locally with no settings", () => {
    const config = loadConfig({ NODE_ENV: "development" });
    expect(config.FIREBASE_AUTH_EMULATOR_HOST).toBe("127.0.0.1:9099");
  });

  it("requires real settings in production", () => {
    expect(() => loadConfig({ NODE_ENV: "production" })).toThrow(/MONGODB_URI/);
  });

  it("refuses the sign-in emulator in production", () => {
    expect(() =>
      loadConfig({
        NODE_ENV: "production",
        MONGODB_URI: "mongodb://db/x",
        FIREBASE_PROJECT_ID: "p",
        FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
      }),
    ).toThrow(/fake sign-ins/);
  });
});
