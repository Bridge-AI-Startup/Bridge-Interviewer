import type { SessionDto } from "@interviewer/shared";
import { Room } from "@/components/room/Room";

export function Live({ session, onEnded }: { session: SessionDto; onEnded: (s: SessionDto) => void }) {
  return <Room session={session} onEnded={onEnded} />;
}
