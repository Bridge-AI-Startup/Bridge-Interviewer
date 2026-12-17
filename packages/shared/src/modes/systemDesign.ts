import type { ModeDefinition } from "./types";

/** Scaffolded only. See .ctx/state/plans/system-design.md. */
export const systemDesignMode: ModeDefinition = {
  id: "system-design",
  name: "System design",
  tagline: "Design a system on a whiteboard and defend the tradeoffs.",
  status: "planned",
  workspace: "whiteboard",
  phases: [
    { id: "requirements", name: "Requirements", targetMinutes: 6, goal: "See whether they scope the problem." },
    { id: "estimates", name: "Estimates", targetMinutes: 4, goal: "Check rough sizing of traffic and storage." },
    { id: "high-level", name: "High-level design", targetMinutes: 12, goal: "Get the main components and data flow on the board." },
    { id: "deep-dive", name: "Deep dive", targetMinutes: 10, goal: "Go deep on one component." },
    { id: "tradeoffs", name: "Tradeoffs", targetMinutes: 5, goal: "Discuss failure modes and alternatives." },
    { id: "wrap-up", name: "Wrap up", targetMinutes: 3, goal: "Close the interview." },
  ],
  evidence: ["transcript", "board-snapshot", "hint", "phase-change"],
  rubric: [
    { id: "requirements", name: "Requirements", description: "Clarified scope and constraints.", scoredBy: "model" },
    { id: "structure", name: "Structure", description: "Proposed a coherent set of components.", scoredBy: "model" },
    { id: "depth", name: "Depth", description: "Went deep on at least one part.", scoredBy: "model" },
    { id: "scaling", name: "Scaling", description: "Handled growth and failure sensibly.", scoredBy: "model" },
    { id: "tradeoffs", name: "Tradeoffs", description: "Weighed alternatives honestly.", scoredBy: "model" },
    { id: "communication", name: "Communication", description: "Explained the design clearly.", scoredBy: "model" },
  ],
  options: { difficulties: ["easy", "medium", "hard"], languages: [] },
  prompt: {
    role: "You are a staff engineer running a practice system design interview.",
    goals: ["Ask about what was just drawn."],
    avoid: ["Insisting on one right design."],
  },
};
