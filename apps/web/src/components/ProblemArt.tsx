import type { ProblemSummary } from "@interviewer/shared";
import { ART } from "@/pages/landing/Landing";
import { FALLBACK, FRAME, TOPIC_ART, VARS } from "./art";
import { TOPIC_OWN } from "./topicArt";

/** The drawing for a topic by itself, for the topic picker. Every topic we know by name has its own. */
export function TopicArt({ topic, className }: { topic: string; className?: string }) {
  return (
    <div className={`${FRAME} ${className ?? ""}`} style={VARS}>
      <svg viewBox="0 0 162 100" aria-hidden="true">
        {TOPIC_OWN[topic] ?? TOPIC_ART.find(([test]) => test.test(topic))?.[1] ?? FALLBACK}
      </svg>
    </div>
  );
}

/** The picture for a problem's card. It takes its ink from the text colour, its fill from `--ah`, and `--bg` is the card behind it. */
export function ProblemArt({ problem, className }: { problem: ProblemSummary; className?: string }) {
  const own = ART[problem.title];
  // The first topic that has a picture wins, so the picture agrees with the topics the card lists first.
  const byTopic = problem.topics.map((topic) => TOPIC_ART.find(([test]) => test.test(topic))).find(Boolean)?.[1];
  const drawn = own ?? (
    <svg viewBox="0 0 162 100" aria-hidden="true">
      {byTopic ?? FALLBACK}
    </svg>
  );
  return (
    <div className={`${FRAME} ${className ?? ""}`} style={VARS}>
      {drawn}
    </div>
  );
}
