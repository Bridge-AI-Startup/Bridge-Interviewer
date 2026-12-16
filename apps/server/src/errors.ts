import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from "express";
import { ZodError } from "zod";
import type { ApiErrorBody } from "@interviewer/shared";

/** An error whose message is safe to show to the person using the app. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what = "That page") => new HttpError(404, "not_found", `${what} was not found.`);

/** Express 4 does not catch rejected promises, so async routes go through this. */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500;
  let body: ApiErrorBody = { error: { code: "internal", message: "Something went wrong. Try again." } };

  if (err instanceof HttpError) {
    status = err.status;
    body = { error: { code: err.code, message: err.message } };
  } else if (err instanceof ZodError) {
    status = 400;
    body = { error: { code: "invalid_request", message: "The request was not valid." } };
  } else if (err?.type === "entity.parse.failed" || err?.type === "entity.too.large") {
    status = err.status ?? 400;
    body = { error: { code: "invalid_request", message: "The request body could not be read." } };
  } else {
    console.error("[server] unhandled error:", err);
  }

  res.status(status).json(body);
};
