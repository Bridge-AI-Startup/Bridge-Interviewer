import type { SessionDto } from "@interviewer/shared";
import { Card } from "@/components/ui/card";
import { TestResults } from "@/components/room/TestResults";
import { describeSession } from "@/lib/sessions";

export function Finished({ session }: { session: SessionDto; onChange: (s: SessionDto) => void }) {
  return (
    <Card className="mt-4 space-y-4">
      <div>
        <h1 className="text-xl font-semibold capitalize">{describeSession(session)}</h1>
        <p className="text-sm text-stone-600">
          {session.status === "abandoned" ? "This interview was not started." : `${session.problemTitle ?? "Interview"} · ended`}
        </p>
      </div>
      {session.latestRun && <TestResults run={session.latestRun} />}
    </Card>
  );
}
