import { ProfileInput, type ProfileDto } from "@interviewer/shared";
import type { SignedInUser } from "../auth/supabase";
import { query } from "../db/pool";

/** The person's account setup answers, or null if they haven't finished setup. */
export async function getProfile(user: SignedInUser): Promise<ProfileDto | null> {
  const found = await query<ProfileDto>(
    `select name, goal, timeline, language, email from profiles where user_id = $1 and setup_done_at is not null`,
    [user.uid],
  );
  return found.rows[0] ?? null;
}

/** Saves account setup. Safe to send again: it replaces the earlier answers. */
export async function saveProfile(user: SignedInUser, body: unknown, now: Date): Promise<ProfileDto> {
  const input = ProfileInput.parse(body);
  await query(
    `insert into profiles (user_id, email, name, goal, timeline, language, setup_done_at)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (user_id) do update set email = excluded.email, name = excluded.name, goal = excluded.goal,
       timeline = excluded.timeline, language = excluded.language, updated_at = now()`,
    [user.uid, user.email, input.name, input.goal, input.timeline, input.language, now],
  );
  return { ...input, email: user.email };
}
