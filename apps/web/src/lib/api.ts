import type {
  ApiErrorBody,
  BoardResult,
  CreateSessionRequest,
  Engine,
  EventDto,
  HintResult,
  LiveState,
  NextPartResult,
  PlanDto,
  ProblemSummary,
  ProfileDto,
  ProfileInput,
  SessionDto,
  StartSessionRequest,
  TestRunResult,
  TranscriptEntry,
  TranscriptLine,
  SettingsDto,
} from "@interviewer/shared";
import { supabase } from "./supabase";

export const BASE_URL = import.meta.env.VITE_API_URL || "/api";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const errorMessage = (err: unknown, fallback = "Something went wrong. Try again.") =>
  err instanceof ApiError ? err.message : fallback;

export async function authHeader(): Promise<Record<string, string>> {
  // Reads the saved sign-in and refreshes it first if it is about to run out.
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiRequest<T>(
  path: string,
  init: { method?: string; body?: unknown; keepalive?: boolean } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(await authHeader()),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      keepalive: init.keepalive,
    });
  } catch {
    throw new ApiError(0, "network", "Couldn't reach the server. Check your connection and try again.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data as ApiErrorBody | null)?.error;
    throw new ApiError(response.status, error?.code ?? "unknown", error?.message ?? "Something went wrong. Try again.");
  }
  return data as T;
}

const session = (id: string) => `/sessions/${encodeURIComponent(id)}`;

export const api = {
  profile: () => apiRequest<{ profile: ProfileDto | null }>("/profile").then((r) => r.profile),
  saveProfile: (body: ProfileInput) => apiRequest<{ profile: ProfileDto }>("/profile", { method: "PUT", body }).then((r) => r.profile),
  settings: () => apiRequest<{ settings: SettingsDto }>("/settings").then((r) => r.settings),
  plan: () => apiRequest<{ plan: PlanDto }>("/plan").then((r) => r.plan),
  /** The address of Stripe's page for subscribing. */
  checkout: () => apiRequest<{ url: string }>("/billing/checkout", { method: "POST", body: {} }).then((r) => r.url),
  /** The address of Stripe's page for changing a card or cancelling. */
  billingPortal: () => apiRequest<{ url: string }>("/billing/portal", { method: "POST", body: {} }).then((r) => r.url),
  // The web app goes live before the server on a release, so an older server may leave these two out.
  problems: () =>
    apiRequest<{ problems: ProblemSummary[] }>("/problems").then((r) => r.problems.map((p) => ({ ...p, kind: p.kind ?? "algorithm", companies: p.companies ?? [] }))),
  listSessions: () => apiRequest<{ sessions: SessionDto[] }>("/sessions").then((r) => r.sessions),
  getSession: (id: string) => apiRequest<{ session: SessionDto }>(session(id)).then((r) => r.session),
  createSession: (body: CreateSessionRequest) =>
    apiRequest<{ session: SessionDto }>("/sessions", { method: "POST", body }).then((r) => r.session),
  startSession: (id: string, body: StartSessionRequest) =>
    apiRequest<{ session: SessionDto }>(`${session(id)}/start`, { method: "POST", body }).then((r) => r.session),
  saveCode: (id: string, code: string, keepalive = false) =>
    apiRequest<{ saved: boolean }>(`${session(id)}/code`, { method: "POST", body: { code }, keepalive }),
  runCode: (id: string, code: string, kind: "examples" | "hidden" | "custom", input?: string[]) =>
    apiRequest<{ run: TestRunResult }>(`${session(id)}/runs`, { method: "POST", body: { code, kind, input } }).then((r) => r.run),
  endSession: (id: string, reason: "finished" | "abandoned" | "technical" = "finished") =>
    apiRequest<{ session: SessionDto }>(`${session(id)}/end`, { method: "POST", body: { reason } }).then((r) => r.session),
  transcript: (id: string) => apiRequest<{ lines: TranscriptEntry[] }>(`${session(id)}/transcript`).then((r) => r.lines),
  addTranscript: (id: string, lines: Pick<TranscriptLine, "speaker" | "text">[]) =>
    apiRequest<{ saved: number }>(`${session(id)}/transcript`, { method: "POST", body: { lines } }),
  sendMessage: (id: string, text: string) =>
    apiRequest<{ lines: TranscriptEntry[] }>(`${session(id)}/messages`, { method: "POST", body: { text } }).then((r) => r.lines),
  voiceToken: (id: string, resume: boolean) =>
    apiRequest<{ token: string; engine: Engine | null; prompt: string; firstMessage: string; context: string; extraBody: Record<string, unknown> | null }>(`${session(id)}/voice/token`, {
      method: "POST",
      body: { resume },
    }),
  switchToText: (id: string) => apiRequest<{ channel: "text" }>(`${session(id)}/channel/text`, { method: "POST", body: {} }),
  live: (id: string) => apiRequest<{ live: LiveState }>(`${session(id)}/live`).then((r) => r.live),
  /** The record as the interviewer reads it: current code, latest run and the clock. */
  work: (id: string) => apiRequest<{ work: string }>(`${session(id)}/work`).then((r) => r.work),
  /** The interviewer asks to move on to the next part of the problem. */
  nextPart: (id: string) => apiRequest<{ result: NextPartResult; session: SessionDto }>(`${session(id)}/next-part`, { method: "POST", body: {} }),
  /** The interviewer writes on the board beside the code. */
  showOnBoard: (id: string, text: string) =>
    apiRequest<{ result: BoardResult }>(`${session(id)}/board`, { method: "POST", body: { text } }).then((r) => r.result),
  saveBoardNotes: (id: string, notes: string) => apiRequest<{ saved: boolean }>(`${session(id)}/board/notes`, { method: "POST", body: { notes } }),
  ackMove: (id: string, moveId: string, delivered: boolean) =>
    apiRequest<{ applied: boolean }>(`${session(id)}/moves/${encodeURIComponent(moveId)}/ack`, { method: "POST", body: { delivered } }),
  hint: (id: string, reason = "") =>
    apiRequest<{ hint: HintResult; lines: TranscriptEntry[] }>(`${session(id)}/hints`, { method: "POST", body: { reason } }),
  deleteSession: (id: string) => apiRequest<{ deleted: boolean }>(session(id), { method: "DELETE" }),
  retryReport: (id: string) =>
    apiRequest<{ session: SessionDto }>(`${session(id)}/report/retry`, { method: "POST", body: {} }).then((r) => r.session),
  recordingStart: (id: string) =>
    apiRequest<{ nextIndex: number }>(`${session(id)}/recording/start`, { method: "POST", body: {} }),
  recordingFinish: (id: string) =>
    apiRequest<{ status: string }>(`${session(id)}/recording/finish`, { method: "POST", body: {} }),
  recordingLink: (id: string) =>
    apiRequest<{ url: string; absolute: boolean }>(`${session(id)}/recording/link`).then((r) => (r.absolute ? r.url : `${BASE_URL}${r.url}`)),
  uploadChunk: async (id: string, index: number, blob: Blob) => {
    const response = await fetch(`${BASE_URL}${session(id)}/recording/chunks/${index}`, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream", ...(await authHeader()) },
      body: blob,
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
      throw new ApiError(response.status, data?.error.code ?? "unknown", data?.error.message ?? "Upload failed.");
    }
  },
  events: (id: string) => apiRequest<{ events: EventDto[] }>(`${session(id)}/events`).then((r) => r.events),
};
