import { getMode, LANGUAGE_LABELS, type SessionDto } from "@interviewer/shared";

export function describeSession(session: SessionDto): string {
  const parts = [getMode(session.mode).name, session.difficulty];
  if (session.language) parts.push(LANGUAGE_LABELS[session.language]);
  return parts.join(" · ");
}
