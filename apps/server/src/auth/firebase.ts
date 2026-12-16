import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { Config } from "../config";

export interface SignedInUser {
  uid: string;
  email: string | null;
}

export type TokenVerifier = (idToken: string) => Promise<SignedInUser>;

/**
 * Verifies Firebase ID tokens. Needs only the project ID: Firebase's public
 * keys are fetched automatically, so no service account is required.
 */
export function createFirebaseVerifier(config: Config): TokenVerifier {
  if (config.FIREBASE_AUTH_EMULATOR_HOST) {
    // firebase-admin reads this variable directly.
    process.env.FIREBASE_AUTH_EMULATOR_HOST = config.FIREBASE_AUTH_EMULATOR_HOST;
  }
  const app = getApps()[0] ?? initializeApp({ projectId: config.FIREBASE_PROJECT_ID });
  const auth = getAuth(app);

  return async (idToken) => {
    const decoded = await auth.verifyIdToken(idToken);
    return { uid: decoded.uid, email: decoded.email ?? null };
  };
}
