/**
 * Times the server's side of voice design "server": how long the interviewer
 * model takes to start and finish a reply, with a realistic prompt and code.
 * It leaves out the hop to and from ElevenLabs.
 *   npx tsx --env-file-if-exists=.env scripts/time-replies.ts
 */
import mongoose from "mongoose";
import { loadConfig } from "../src/config";
import { interviewerBrief, workText } from "../src/interviewer/record";
import { createLlm } from "../src/llm";
import { InterviewSession, type InterviewSessionDoc } from "../src/models/interviewSession";
import { chooseProblem, starterCode } from "../src/problems";
import { toReplyMessages } from "../src/services/voiceLlm";

const config = loadConfig();
const llm = createLlm(config);
if (!llm?.chatStream) throw new Error("Needs an Anthropic key: the streaming reply is what is being timed.");

const now = new Date();
const problem = chooseProblem("medium", []);
const session = {
  ...new InterviewSession({ userId: "timing", mode: "coding", difficulty: "medium", language: "python" }).toObject(),
  problemId: problem.id,
  status: "in-progress",
  engine: "server",
  startedAt: new Date(now.getTime() - 12 * 60_000),
  deadlineAt: new Date(now.getTime() + 28 * 60_000),
  codeChangedAt: new Date(now.getTime() - 3000),
  latestCode: `${starterCode(problem, "python").trimEnd()}\n    seen = {}\n    for i in range(1, len(nums)):\n        if nums[i] in seen:\n            return True\n        seen[nums[i]] = i\n    return False\n`,
} as unknown as InterviewSessionDoc;

const turns = [
  "Okay, I think that handles it. I'm using a dictionary so each lookup is constant time.",
  "Hmm, let me think about the edge cases for a second.",
  "So the time complexity should be linear, right?",
];
const said: { role: string; content: string }[] = [{ role: "assistant", content: "Hi, thanks for joining. Tell me a little about yourself." }];
console.log(`Model ${llm.model("conversation")}, problem "${problem.title}"`);
for (const turn of turns) {
  said.push({ role: "user", content: turn });
  const started = Date.now();
  let first: number | null = null;
  let reply = "";
  for await (const piece of llm.chatStream({ role: "conversation", system: interviewerBrief(session, "server", now), messages: toReplyMessages(said, workText(session, now)), maxTokens: 300 })) {
    first ??= Date.now() - started;
    reply += piece;
  }
  console.log(`first words ${first} ms, whole reply ${Date.now() - started} ms: ${reply}`);
  said.push({ role: "assistant", content: reply });
}
await mongoose.disconnect();
