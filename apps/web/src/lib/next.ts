/** Where to go after sign-in. Only paths inside this site: a link can't send someone elsewhere. */
export const safeNext = (next: string | null | undefined, fallback = "/practice") =>
  next && /^\/(?!\/)/.test(next) && !next.startsWith("/signup") && !next.startsWith("/login") && !next.startsWith("/auth/") ? next : fallback;
