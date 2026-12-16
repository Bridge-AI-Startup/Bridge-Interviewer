import { z } from "zod";

/** Local development runs with no .env: local MongoDB and the sign-in emulator. */
const DEVELOPMENT_DEFAULTS = {
  MONGODB_URI: "mongodb://127.0.0.1:27017/interviewer",
  FIREBASE_PROJECT_ID: "demo-interviewer",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
};

const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);

const ConfigSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    MONGODB_URI: z.string().min(1),
    FIREBASE_PROJECT_ID: z.string().min(1),
    FIREBASE_AUTH_EMULATOR_HOST: z.preprocess(emptyToUndefined, z.string().optional()),
    WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
  })
  .refine((c) => !(c.NODE_ENV === "production" && c.FIREBASE_AUTH_EMULATOR_HOST), {
    message: "Must not be set in production: it would accept fake sign-ins.",
    path: ["FIREBASE_AUTH_EMULATOR_HOST"],
  });

export type Config = z.infer<typeof ConfigSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const defaults = env.NODE_ENV === "production" ? {} : DEVELOPMENT_DEFAULTS;
  const parsed = ConfigSchema.safeParse({ ...defaults, ...env });
  if (!parsed.success) {
    throw new Error(`Invalid server configuration:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}
