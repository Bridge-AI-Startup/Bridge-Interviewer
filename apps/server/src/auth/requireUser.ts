import type { RequestHandler } from "express";
import { HttpError } from "../errors";
import type { SignedInUser, TokenVerifier } from "./firebase";

declare module "express-serve-static-core" {
  interface Request {
    user?: SignedInUser;
  }
}

export function requireUser(verify: TokenVerifier): RequestHandler {
  return (req, _res, next) => {
    const match = /^Bearer (\S+)$/.exec(req.get("authorization") ?? "");
    if (!match?.[1]) {
      next(new HttpError(401, "unauthenticated", "Sign in to continue."));
      return;
    }
    verify(match[1]).then(
      (user) => {
        req.user = user;
        next();
      },
      () => next(new HttpError(401, "unauthenticated", "Your sign-in has expired. Sign in again.")),
    );
  };
}

/** For handlers behind requireUser. */
export function currentUser(req: { user?: SignedInUser }): SignedInUser {
  if (!req.user) throw new HttpError(401, "unauthenticated", "Sign in to continue.");
  return req.user;
}
