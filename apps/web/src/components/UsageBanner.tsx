import type { UsageDto } from "@interviewer/shared";

export function UsageBanner({ usage }: { usage: UsageDto }) {
  const left = Math.max(0, usage.interviewsLimit - usage.interviewsUsed);
  if (usage.interviewsLimit >= 1000) return null;
  return (
    <p className="mb-6 rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700" data-testid="usage">
      {left === 0
        ? `You've used all ${usage.interviewsLimit} free practice interviews in the beta. Your past feedback stays here.`
        : `Free beta: ${left} of ${usage.interviewsLimit} interviews left, about ${usage.minutesPerInterview} minutes each.`}
    </p>
  );
}
