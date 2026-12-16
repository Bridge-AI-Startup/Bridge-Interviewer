import type { ApiErrorBody, CreateSessionRequest, SessionDto } from "@interviewer/shared";
import { auth } from "./firebase";

const BASE_URL = import.meta.env.VITE_API_URL || "/api";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function apiRequest<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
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

export const api = {
  listSessions: () => apiRequest<{ sessions: SessionDto[] }>("/sessions").then((r) => r.sessions),
  getSession: (id: string) =>
    apiRequest<{ session: SessionDto }>(`/sessions/${encodeURIComponent(id)}`).then((r) => r.session),
  createSession: (body: CreateSessionRequest) =>
    apiRequest<{ session: SessionDto }>("/sessions", { method: "POST", body }).then((r) => r.session),
};
