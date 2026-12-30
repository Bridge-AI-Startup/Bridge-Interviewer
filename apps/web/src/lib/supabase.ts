import { createClient } from "@supabase/supabase-js";

const env = import.meta.env;

if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY) {
  throw new Error("Supabase is not configured. See apps/web/.env.example.");
}

/** Sign-in only. Interviews and everything else go through our own server. */
export const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
  auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
});
