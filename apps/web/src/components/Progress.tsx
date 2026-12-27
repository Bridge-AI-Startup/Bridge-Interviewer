import type { AreaProgress } from "@/lib/sessions";
import { scoreTone } from "@/lib/sessions";
import { cn } from "@/lib/utils";

/** Each feedback area across every interview so far, with the weakest one called out. */
export function Progress({ areas, interviews }: { areas: AreaProgress[]; interviews: number }) {
  const scored = areas.filter((a) => a.average !== null);
  const lowest = scored.reduce<AreaProgress | null>((a, b) => (a === null || b.average! < a.average! ? b : a), null);
  // Only call an area the weakest when it really is lower than another.
  const weakest = lowest && scored.some((a) => a.average! > lowest.average!) ? lowest : null;

  return (
    <section aria-label="Your feedback so far" className="panel flex flex-col p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-sans text-[15px] font-semibold tracking-normal">Your feedback so far</h2>
        <span className="label">
          {interviews === 0 ? "No scored interviews" : `${interviews} scored interview${interviews === 1 ? "" : "s"}`}
        </span>
      </div>
      <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {areas.map((area) => (
          <li key={area.id} title={area.description}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className={cn(area.id === weakest?.id && "font-medium")}>{area.name}</span>
              {area.average === null ? (
                <span className="text-xs text-ink/40">No score yet</span>
              ) : (
                <span className="font-mono text-xs text-ink/50">
                  <b className={cn("text-[13px]", scoreTone(area.average))}>{area.average.toFixed(1)}</b>/5
                </span>
              )}
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-black/[.07]">
              {area.average !== null && (
                <div className={cn("h-full rounded-full bg-current", scoreTone(area.average))} style={{ width: `${(area.average / 5) * 100}%` }} />
              )}
            </div>
          </li>
        ))}
      </ul>
      <div className="hairline mt-5 border-t pt-4 text-sm">
        {weakest ? (
          <p className="line-clamp-2" title={weakest.latest ?? undefined}>
            <span className="label mr-2 text-accent">Work on</span>
            <span className="font-medium">{weakest.name}.</span> <span className="text-ink/60">{weakest.latest}</span>
          </p>
        ) : (
          <p className="text-ink/55">
            {scored.length === 0
              ? "Finish an interview and your scores in each area collect here."
              : "Your scored areas are level so far. A few more interviews will show where to focus."}
          </p>
        )}
      </div>
    </section>
  );
}
