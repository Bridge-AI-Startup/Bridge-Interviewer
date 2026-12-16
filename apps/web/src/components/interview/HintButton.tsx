import { useState } from "react";
import { Button } from "@/components/ui/button";

export function HintButton({ used, max, onHint }: { used: number; max: number; onHint: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const left = max - used;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy || left <= 0}
      title="The interviewer gives a nudge. Hints are noted in your report."
      onClick={async () => {
        setBusy(true);
        try {
          await onHint();
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Asking…" : left > 0 ? `Ask for a hint (${used}/${max})` : "No hints left"}
    </Button>
  );
}
