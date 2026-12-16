import { createHmac, timingSafeEqual } from "node:crypto";

/** Signs media links so a <video> element can load them without a sign-in header. */
export function signMedia(secret: string, sessionId: string, expiresAt: number): string {
  return createHmac("sha256", secret).update(`media:${sessionId}:${expiresAt}`).digest("base64url");
}

export function verifyMedia(secret: string, sessionId: string, expiresAt: number, signature: string, now: number): boolean {
  if (!Number.isFinite(expiresAt) || expiresAt < now) return false;
  const expected = Buffer.from(signMedia(secret, sessionId, expiresAt));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
