import { z } from "zod";
import { DIFFICULTIES, LANGUAGES, MODE_IDS, type ModeDefinition } from "./modes";

export const SESSION_STATUSES = ["created", "in-progress", "completed", "abandoned"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const CreateSessionRequest = z.strictObject({
  mode: z.enum(MODE_IDS),
  difficulty: z.enum(DIFFICULTIES),
  language: z.enum(LANGUAGES).optional(),
});
export type CreateSessionRequest = z.infer<typeof CreateSessionRequest>;

export interface SessionDto {
  id: string;
  mode: CreateSessionRequest["mode"];
  difficulty: CreateSessionRequest["difficulty"];
  language: NonNullable<CreateSessionRequest["language"]> | null;
  status: SessionStatus;
  createdAt: string;
}

/**
 * Checks options that depend on the mode. Returns a message for the person,
 * or null when the options are fine. Used by both the server and the web app.
 */
export function checkSessionOptions(
  mode: ModeDefinition,
  request: CreateSessionRequest,
): string | null {
  if (!mode.options.difficulties.includes(request.difficulty)) {
    return `${mode.name} interviews do not offer ${request.difficulty} difficulty.`;
  }
  if (mode.options.languages.length > 0) {
    if (!request.language) return "Choose a language.";
    if (!mode.options.languages.includes(request.language)) {
      return `${mode.name} interviews do not support ${request.language}.`;
    }
  } else if (request.language) {
    return `${mode.name} interviews do not use a programming language.`;
  }
  return null;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}
