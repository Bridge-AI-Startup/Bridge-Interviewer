import { MAX_BOARD_NOTES } from "@interviewer/shared";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const SAVE_DELAY_MS = 600;
const FLASH_MS = 4000;

/**
 * The board beside the code. The interviewer writes examples on the top half
 * instead of reading symbols aloud; the bottom half is the candidate's own
 * notes, which the interviewer can see. Nothing here is run or tested.
 */
export function Board({
  sessionId,
  shown,
  version,
  initialNotes,
  readOnly,
}: {
  sessionId: string;
  shown: string;
  /** Grows each time the interviewer writes. */
  version: number;
  initialNotes: string;
  readOnly: boolean;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(initialNotes);
  const saved = useRef(initialNotes);

  const save = () => {
    window.clearTimeout(timer.current);
    const value = latest.current;
    if (value === saved.current) return;
    saved.current = value;
    api.saveBoardNotes(sessionId, value).catch(() => {
      saved.current = ""; // Try again on the next change.
    });
  };
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => () => saveRef.current(), []);

  // Draw the eye to the board for a few seconds when the interviewer writes on it.
  // A cleared board (a new part started) has nothing to point at.
  const [settled, setSettled] = useState(version);
  const fresh = Boolean(shown) && version > settled;
  useEffect(() => {
    if (!fresh) return;
    const off = window.setTimeout(() => setSettled(version), FLASH_MS);
    return () => window.clearTimeout(off);
  }, [fresh, version]);

  return (
    <section
      aria-label="Board"
      data-testid="board"
      className={cn(
        "panel flex min-h-0 flex-1 flex-col transition-colors",
        fresh && "border-accent",
      )}
    >
      <div className="hairline flex h-11 items-center justify-between border-b px-4">
        <h2 className="font-sans text-sm font-semibold tracking-normal">Board</h2>
        <span
          className={cn(
            fresh ? "chip chip-pulse text-accent" : "label",
          )}
          role="status"
        >
          {fresh ? "The interviewer wrote here" : "Not run or tested"}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {shown ? (
          <pre
            data-testid="board-shown"
            className={cn(
              "overflow-x-auto whitespace-pre rounded-[10px] px-3 py-2 font-mono text-[15px] leading-relaxed",
              fresh ? "bg-accent/[.07] text-indigo-950 shadow-[inset_2px_0_0_var(--color-accent)]" : "bg-black/[.03] text-ink",
            )}
          >
            {shown}
          </pre>
        ) : (
          <p className="text-sm text-ink/50">
            The interviewer writes examples here.
          </p>
        )}
        <textarea
          aria-label="Your notes"
          data-testid="board-notes"
          value={notes}
          readOnly={readOnly}
          maxLength={MAX_BOARD_NOTES}
          spellCheck={false}
          placeholder="Your notes. Work an example through here; the interviewer can see it."
          onChange={(e) => {
            latest.current = e.target.value;
            setNotes(e.target.value);
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(save, SAVE_DELAY_MS);
          }}
          onBlur={save}
          className="min-h-[56px] flex-1 resize-none rounded-[10px] border border-black/10 px-3 py-2 font-mono text-[13px] outline-none transition-colors placeholder:text-ink/35 focus:border-accent"
        />
      </div>
    </section>
  );
}
