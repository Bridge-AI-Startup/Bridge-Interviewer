import type { ModeDefinition } from "./types";

/** Scaffolded only. See .ctx/state/plans/behavioral.md. */
export const behavioralMode: ModeDefinition = {
  id: "behavioral",
  name: "Behavioral",
  tagline: "Tell stories about your work and get pushed on the details.",
  status: "planned",
  workspace: "conversation",
  phases: [
    { id: "intro", name: "Intro", targetMinutes: 2, goal: "Set expectations." },
    { id: "questions", name: "Questions", targetMinutes: 30, goal: "Ask 3 or 4 questions and follow up until each story is clear." },
    { id: "their-questions", name: "Your questions", targetMinutes: 5, goal: "Let them ask about the role." },
    { id: "wrap-up", name: "Wrap up", targetMinutes: 3, goal: "Close the interview." },
  ],
  evidence: ["transcript", "phase-change"],
  rubric: [
    { id: "specificity", name: "Specificity", description: "Described a real situation with concrete detail.", scoredBy: "model" },
    { id: "ownership", name: "Ownership", description: "Made clear what they personally did.", scoredBy: "model" },
    { id: "impact", name: "Impact", description: "Explained the result and how they knew.", scoredBy: "model" },
    { id: "structure", name: "Structure", description: "Told the story in an order that was easy to follow.", scoredBy: "model" },
  ],
  options: { difficulties: ["easy", "medium", "hard"], languages: [] },
  prompt: {
    role: "You are a thoughtful hiring manager running a practice behavioral interview.",
    goals: ["Follow up on the biggest gap in each story."],
    avoid: ["Inventing details they did not give."],
  },
};
