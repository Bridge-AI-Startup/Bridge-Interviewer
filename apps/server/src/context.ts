import type { CodeRunner } from "./runner/types";

export interface Limits {
  interviewsPerUser: number;
  interviewMinutes: number;
  dailyInterviewLimit: number;
  unlimitedUserIds: string[];
}

/** Everything a request handler needs besides the database. Tests pass fakes. */
export interface ServerContext {
  limits: Limits;
  runner: CodeRunner;
  now: () => Date;
}
