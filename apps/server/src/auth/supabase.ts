import { createRemoteJWKSet, jwtVerify } from "jose";
import type { Config } from "../config";

export interface SignedInUser {
  uid: string;
  email: string | null;
}

export type TokenVerifier = (accessToken: string) => Promise<SignedInUser>;

/**
 * Verifies Supabase access tokens against the project's public signing keys,
 * which are fetched and cached automatically. No secret is needed.
 */
export function createSupabaseVerifier(config: Pick<Config, "SUPABASE_URL">): TokenVerifier {
  if (!config.SUPABASE_URL) {
    return async () => {
      throw new Error("Sign-in is not set up: SUPABASE_URL is missing.");
    };
  }
  const issuer = `${config.SUPABASE_URL.replace(/\/$/, "")}/auth/v1`;
  const keys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

  return async (accessToken) => {
    const { payload } = await jwtVerify(accessToken, keys, { issuer, audience: "authenticated", algorithms: ["ES256", "RS256"] });
    // Everyone has an account: a token for an anonymous visitor is not a sign-in.
    if (!payload.sub || payload.is_anonymous === true) throw new Error("Not a signed-in user.");
    return { uid: payload.sub, email: typeof payload.email === "string" ? payload.email : null };
  };
}
