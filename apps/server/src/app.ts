import cors from "cors";
import express from "express";
import helmet from "helmet";
import { currentUser, requireUser } from "./auth/requireUser";
import type { TokenVerifier } from "./auth/firebase";
import { asyncHandler, errorHandler, notFound } from "./errors";
import { createSession, getSession, listSessions } from "./services/sessions";

export interface AppDependencies {
  verifyToken: TokenVerifier;
  isDatabaseReady: () => boolean;
  webOrigin: string;
}

export function createApp({ verifyToken, isDatabaseReady, webOrigin }: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: webOrigin }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => {
    const database = isDatabaseReady();
    res.status(database ? 200 : 503).json({ ok: database, database: database ? "up" : "down" });
  });

  const signedIn = requireUser(verifyToken);

  app.get(
    "/api/sessions",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ sessions: await listSessions(currentUser(req).uid) });
    }),
  );

  app.post(
    "/api/sessions",
    signedIn,
    asyncHandler(async (req, res) => {
      res.status(201).json({ session: await createSession(currentUser(req).uid, req.body) });
    }),
  );

  app.get(
    "/api/sessions/:id",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ session: await getSession(currentUser(req).uid, String(req.params.id)) });
    }),
  );

  app.use("/api", (_req, _res, next) => next(notFound()));
  app.use(errorHandler);
  return app;
}
