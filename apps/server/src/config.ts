import { z } from "zod";

/** Local development runs with no .env except SUPABASE_URL for sign-in: a local Postgres database named interviewer. */
const DEVELOPMENT_DEFAULTS = {
  DATABASE_URL: "postgresql://127.0.0.1:5432/interviewer",
  INTERVIEWS_PER_DAY: "1000",
  FREE_SPOKEN_INTERVIEWS: "1000",
};

const emptyToUndefined = (value: unknown) => (value === "" ? undefined : value);
const optionalString = z.preprocess(emptyToUndefined, z.string().optional());
const positiveInt = (fallback: number) => z.preprocess(emptyToUndefined, z.coerce.number().int().positive().default(fallback));

const ConfigSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    /** Postgres: the Supabase project's connection string, or a local database. */
    DATABASE_URL: z.string().min(1),
    /** Supabase's CA certificate (PEM). With it the database's identity is checked, not just the connection encrypted. */
    DATABASE_CA_CERT: optionalString,
    /** The Supabase project's address, https://<ref>.supabase.co. Sign-in tokens are checked against its public keys. */
    SUPABASE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    WEB_ORIGIN: z.string().url().default("http://localhost:5173"),

    INTERVIEW_MINUTES: positiveInt(40),
    /** How many interviews one person can start per UTC day. */
    INTERVIEWS_PER_DAY: positiveInt(3),
    /** Spoken interviews a free account can start at any pace. After them it gets one a week. Subscribers have no such limit. */
    FREE_SPOKEN_INTERVIEWS: positiveInt(3),

    // The subscription (Stripe). All three, or nobody can subscribe.
    STRIPE_SECRET_KEY: optionalString,
    /** Signs the webhooks Stripe sends to /api/billing/webhook. */
    STRIPE_WEBHOOK_SECRET: optionalString,
    /** The monthly price people subscribe to. `npm run setup:billing` makes it and prints the id. */
    STRIPE_PRICE_ID: optionalString,

    // Running code.
    CODE_RUNNER: z.preprocess(emptyToUndefined, z.enum(["e2b", "local"]).optional()),
    E2B_API_KEY: optionalString,

    // The director and the report.
    LLM_PROVIDER: z.preprocess(emptyToUndefined, z.enum(["auto", "anthropic", "openai", "none"]).default("auto")),
    ANTHROPIC_API_KEY: optionalString,
    OPENAI_API_KEY: optionalString,
    DIRECTOR_MODEL: optionalString,
    REPORT_MODEL: optionalString,

    // Voice.
    ELEVENLABS_API_KEY: optionalString,
    ELEVENLABS_AGENT_ID: optionalString,
    /** The agent whose replies this server writes (voice design "server"). */
    ELEVENLABS_SERVER_AGENT_ID: optionalString,
    /** ElevenLabs sends this when it asks the server for a reply. */
    VOICE_LLM_SECRET: optionalString,
    /** Its own port, so only this one route has to be reachable from the internet. */
    VOICE_LLM_PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().default(4010)),
    /** Candidates only get Server-led. True also lets a request ask for Agent-led or the original design, for our own tests. */
    VOICE_TRYOUT_DESIGNS: z.preprocess(emptyToUndefined, z.stringbool().default(false)),

    // Recordings.
    /** Archived: off unless set to true. How to bring it back is in state/architecture.md in the shared notes. */
    RECORDING_ENABLED: z.preprocess(emptyToUndefined, z.stringbool().default(false)),
    STORAGE_DIR: z.preprocess(emptyToUndefined, z.string().default("storage")),
    S3_BUCKET: optionalString,
    S3_REGION: optionalString,
    RECORDING_RETENTION_DAYS: positiveInt(30),
    /** Signs short-lived media links. Required in production. */
    SIGNING_SECRET: optionalString,
  })
  .refine((c) => !(c.NODE_ENV === "production" && !c.SUPABASE_URL), {
    message: "Required in production: nobody can sign in without it.",
    path: ["SUPABASE_URL"],
  })
  .refine((c) => [c.STRIPE_SECRET_KEY, c.STRIPE_WEBHOOK_SECRET, c.STRIPE_PRICE_ID].filter(Boolean).length % 3 === 0, {
    message: "Set STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET and STRIPE_PRICE_ID together, or none of them.",
    path: ["STRIPE_SECRET_KEY"],
  })
  .refine((c) => !(c.NODE_ENV === "production" && c.CODE_RUNNER === "local"), {
    message: "Must not be local in production: it runs people's code on the server.",
    path: ["CODE_RUNNER"],
  })
  .refine((c) => !(c.NODE_ENV === "production" && !c.E2B_API_KEY), {
    message: "Required in production to run code safely.",
    path: ["E2B_API_KEY"],
  })
  .refine((c) => !(c.NODE_ENV === "production" && (!c.SIGNING_SECRET || c.SIGNING_SECRET.length < 32)), {
    message: "Required in production, at least 32 characters.",
    path: ["SIGNING_SECRET"],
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

/** E2B when a key is set; otherwise the unsafe local runner, never in production. */
export function codeRunnerKind(config: Config): "e2b" | "local" {
  if (config.CODE_RUNNER) return config.CODE_RUNNER;
  return config.E2B_API_KEY ? "e2b" : "local";
}
