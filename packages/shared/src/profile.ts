import { z } from "zod";

/** What someone is practising for. Asked once, at account setup. */
export const GOALS = [
  ["internship", "An internship"],
  ["new-grad", "A new-grad role"],
  ["experienced", "A role with experience"],
  ["practice", "Just staying sharp"],
] as const;

/** How soon their interviews are. */
export const TIMELINES = [
  ["two-weeks", "In the next two weeks"],
  ["month", "Within a month"],
  ["few-months", "In a few months"],
  ["none", "Nothing scheduled"],
] as const;

export const PROFILE_LANGUAGES = ["python", "java", "cpp", "javascript", "typescript"] as const;

const ids = <T extends readonly (readonly [string, string])[]>(list: T) => list.map(([id]) => id) as [T[number][0], ...T[number][0][]];

export const ProfileInput = z.strictObject({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  goal: z.enum(ids(GOALS)),
  timeline: z.enum(ids(TIMELINES)),
  language: z.enum(PROFILE_LANGUAGES),
});
export type ProfileInput = z.infer<typeof ProfileInput>;

export interface ProfileDto extends ProfileInput {
  email: string | null;
}
