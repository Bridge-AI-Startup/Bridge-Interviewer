import { LANGUAGES, type ModeDefinition } from "./types";

export const codingMode: ModeDefinition = {
  id: "coding",
  name: "Coding",
  tagline: "Solve an algorithm problem out loud, the way a real screen runs.",
  status: "live",
  workspace: "code-editor",
  phases: [
    { id: "intro", name: "Intro", targetMinutes: 2, goal: "Set expectations and present the problem." },
    { id: "clarify", name: "Clarify", targetMinutes: 4, goal: "See whether they pin down inputs, outputs and edge cases." },
    { id: "approach", name: "Approach", targetMinutes: 6, goal: "Hear a plan and its tradeoffs before any code." },
    { id: "code", name: "Code", targetMinutes: 15, goal: "Watch them implement the plan and explain as they go." },
    { id: "test", name: "Test", targetMinutes: 6, goal: "See how they check their work and fix what breaks." },
    { id: "complexity", name: "Complexity", targetMinutes: 4, goal: "Ask for time and space complexity, and how to improve them." },
    { id: "wrap-up", name: "Wrap up", targetMinutes: 3, goal: "Close the interview and take their questions." },
  ],
  evidence: ["transcript", "code-snapshot", "test-run", "hint", "phase-change"],
  rubric: [
    { id: "understanding", name: "Understanding", description: "Restated the problem and resolved ambiguity before coding.", scoredBy: "model", proof: "words" },
    { id: "approach", name: "Approach", description: "Chose a sound plan and explained why.", scoredBy: "model", proof: "words" },
    { id: "correctness", name: "Correctness", description: "Hidden tests passed.", scoredBy: "tests" },
    { id: "testing", name: "Testing", description: "Checked their own work with useful cases.", scoredBy: "model" },
    { id: "complexity", name: "Complexity", description: "Analyzed time and space accurately.", scoredBy: "model" },
    { id: "communication", name: "Communication", description: "Explained their thinking clearly while working.", scoredBy: "model", proof: "words" },
  ],
  options: {
    difficulties: ["easy", "medium", "hard"],
    languages: LANGUAGES,
  },
  prompt: {
    role: "You are a friendly senior engineer running a practice coding interview.",
    goals: [
      "Learn how the person thinks, not just whether they finish.",
      "Ask about the code they just wrote, by name.",
      "Give a graded hint when they are stuck, starting small.",
    ],
    avoid: [
      "Giving the full solution.",
      "Talking over them while they are thinking.",
      "Judging accent or how much they talk.",
    ],
  },
};
