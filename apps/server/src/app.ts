import cors from "cors";
import express, { type Request } from "express";
import helmet from "helmet";
import { currentUser, requireUser } from "./auth/requireUser";
import type { TokenVerifier } from "./auth/supabase";
import type { ServerContext } from "./context";
import { asyncHandler, errorHandler, HttpError, notFound } from "./errors";
import { addTranscript, getTranscript, postMessage, switchToText, voiceToken } from "./services/conversation";
import { listEvents } from "./services/events";
import { saveBoardNotes, showBoard } from "./services/board";
import { ackMove, getLive, getWork, nextPart, requestHint } from "./services/live";
import { addChunk, deleteInterview, finishByRequest, MAX_CHUNK_BYTES, recordingLink, startRecording, streamMedia } from "./services/recording";
import { retryReport } from "./services/report";
import { endByRequest, runCode, saveCode, startInterview } from "./services/interview";
import { getPlan, handleBillingEvent, openPortal, startCheckout } from "./services/plan";
import { getProfile, saveProfile } from "./services/profile";
import { createSession, getSession, listSessions, loadOwned } from "./services/sessions";
import { languagesOf, listedProblems } from "./problems";
import { companiesFor } from "./problems/companies";

export interface AppDependencies {
  verifyToken: TokenVerifier;
  isDatabaseReady: () => Promise<boolean>;
  webOrigin: string;
  ctx: ServerContext;
  /** The voice replies app (services/voiceLlm.ts), also served here under /voice-llm. */
  voiceLlm?: express.Express;
}

export function createApp({ verifyToken, isDatabaseReady, webOrigin, ctx, voiceLlm }: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  // A host that opens one port (Render) reaches the voice replies here. It is
  // mounted first: ElevenLabs is not a browser, and it has its own body limit.
  if (voiceLlm) app.use("/voice-llm", voiceLlm);
  app.use(helmet());
  // Stripe's webhooks. Before the JSON parser: the signature is checked against the exact bytes sent.
  app.post(
    "/api/billing/webhook",
    express.raw({ type: "*/*", limit: "1mb" }),
    asyncHandler(async (req, res) => {
      if (!ctx.billing) throw notFound();
      let event;
      try {
        event = ctx.billing.readEvent(req.body as Buffer, req.get("stripe-signature"));
      } catch {
        throw new HttpError(400, "bad_signature", "That request isn't from Stripe.");
      }
      // A failure here answers 500, and Stripe sends the event again later.
      await handleBillingEvent(ctx, event);
      res.json({ received: true });
    }),
  );
  app.use(cors({ origin: webOrigin }));
  app.use(express.json({ limit: "200kb" }));

  app.get(
    "/api/health",
    asyncHandler(async (_req, res) => {
      const database = await isDatabaseReady();
      res.status(database ? 200 : 503).json({ ok: database, database: database ? "up" : "down" });
    }),
  );

  // Signed links, so a <video> element can load recordings without a sign-in header.
  app.get(
    "/api/media/:id",
    asyncHandler(async (req, res) => {
      await streamMedia(ctx, req, res);
    }),
  );

  const signedIn = requireUser(verifyToken);
  const uid = (req: Request) => currentUser(req).uid;
  const sid = (req: Request) => String(req.params.id);

  app.get(
    "/api/settings",
    signedIn,
    (_req, res) => {
      res.json({
        settings: {
          minutesPerInterview: ctx.limits.interviewMinutes,
          voiceAvailable: Boolean(ctx.voice),
          recordingAvailable: ctx.recordingEnabled,
          engines: {
            agent: Boolean(ctx.tryoutVoiceDesigns && ctx.voice?.engines.agent),
            server: Boolean(ctx.voice?.engines.server),
          },
        },
      });
    },
  );

  // Account setup: null until the person has finished it.
  app.get(
    "/api/profile",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ profile: await getProfile(currentUser(req)) });
    }),
  );
  app.put(
    "/api/profile",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ profile: await saveProfile(currentUser(req), req.body, ctx.now()) });
    }),
  );

  // What the account allows, and Stripe's pages for subscribing and for managing a subscription.
  app.get(
    "/api/plan",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ plan: await getPlan(ctx, uid(req)) });
    }),
  );
  app.post(
    "/api/billing/checkout",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ url: await startCheckout(ctx, currentUser(req)) });
    }),
  );
  app.post(
    "/api/billing/portal",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ url: await openPortal(ctx, uid(req)) });
    }),
  );

  // The problem list: titles only. Statements, tests and hints stay on the server.
  app.get("/api/problems", signedIn, (_req, res) => {
    res.json({
      problems: listedProblems().map((p) => ({
        id: p.id,
        title: p.title,
        difficulty: p.difficulty,
        topics: p.topics ?? [],
        kind: p.kind ?? "algorithm",
        companies: companiesFor(p),
        languages: languagesOf(p),
        followUps: (p.followUps ?? []).map((f) => f.title),
      })),
    });
  });

  app.get(
    "/api/sessions",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ sessions: await listSessions(uid(req)) });
    }),
  );

  app.post(
    "/api/sessions",
    signedIn,
    asyncHandler(async (req, res) => {
      res.status(201).json({ session: await createSession(ctx, uid(req), req.body) });
    }),
  );

  app.get(
    "/api/sessions/:id",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ session: await getSession(uid(req), sid(req)) });
    }),
  );

  app.post(
    "/api/sessions/:id/start",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ session: await startInterview(ctx, uid(req), sid(req), req.body) });
    }),
  );

  app.post(
    "/api/sessions/:id/code",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await saveCode(ctx, uid(req), sid(req), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/runs",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ run: await runCode(ctx, uid(req), sid(req), req.body) });
    }),
  );

  app.post(
    "/api/sessions/:id/end",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ session: await endByRequest(ctx, uid(req), sid(req), req.body) });
    }),
  );

  app.get(
    "/api/sessions/:id/transcript",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ lines: await getTranscript(uid(req), sid(req)) });
    }),
  );

  app.post(
    "/api/sessions/:id/transcript",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await addTranscript(ctx, uid(req), sid(req), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/messages",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await postMessage(ctx, uid(req), sid(req), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/voice/token",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await voiceToken(ctx, uid(req), sid(req), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/channel/text",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await switchToText(ctx, uid(req), sid(req)));
    }),
  );

  app.get(
    "/api/sessions/:id/live",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ live: await getLive(ctx, uid(req), sid(req)) });
    }),
  );

  app.get(
    "/api/sessions/:id/work",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ work: await getWork(ctx, uid(req), sid(req)) });
    }),
  );

  app.post(
    "/api/sessions/:id/next-part",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await nextPart(ctx, uid(req), sid(req)));
    }),
  );

  app.post(
    "/api/sessions/:id/board",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await showBoard(ctx, uid(req), sid(req), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/board/notes",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await saveBoardNotes(uid(req), sid(req), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/moves/:moveId/ack",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await ackMove(ctx, uid(req), sid(req), String(req.params.moveId), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/hints",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await requestHint(ctx, uid(req), sid(req), req.body));
    }),
  );

  app.delete(
    "/api/sessions/:id",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await deleteInterview(ctx, uid(req), sid(req)));
    }),
  );

  app.post(
    "/api/sessions/:id/recording/start",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await startRecording(ctx, uid(req), sid(req)));
    }),
  );

  app.post(
    "/api/sessions/:id/recording/chunks/:index",
    signedIn,
    express.raw({ type: "*/*", limit: MAX_CHUNK_BYTES }),
    asyncHandler(async (req, res) => {
      res.json(await addChunk(ctx, uid(req), sid(req), Number(req.params.index), req.body));
    }),
  );

  app.post(
    "/api/sessions/:id/recording/finish",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await finishByRequest(ctx, uid(req), sid(req)));
    }),
  );

  app.get(
    "/api/sessions/:id/recording/link",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json(await recordingLink(ctx, uid(req), sid(req)));
    }),
  );

  app.post(
    "/api/sessions/:id/report/retry",
    signedIn,
    asyncHandler(async (req, res) => {
      res.json({ session: await retryReport(ctx, uid(req), sid(req)) });
    }),
  );

  app.get(
    "/api/sessions/:id/events",
    signedIn,
    asyncHandler(async (req, res) => {
      const session = await loadOwned(uid(req), sid(req));
      res.json({ events: await listEvents(session._id.toString()) });
    }),
  );

  app.use("/api", (_req, _res, next) => next(notFound()));
  app.use(errorHandler);
  return app;
}
