import { getMode, type SessionDto, type TestRunResult } from "@interviewer/shared";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/field";
import { useCodeSync } from "@/hooks/useCodeSync";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Board } from "./Board";
import { CodeEditor } from "./CodeEditor";
import { CustomTest } from "./CustomTest";
import { PhaseSteps } from "./PhaseSteps";
import { ProblemPanel } from "./ProblemPanel";
import { TestResults } from "./TestResults";
import { Timer } from "./Timer";

export interface RoomProps {
  session: SessionDto;
  onEnded: (session: SessionDto) => void;
  /** The interviewer panel: voice or text conversation. */
  interviewer?: (tools: RoomTools) => ReactNode;
  /** Put the interviewer's controls in the top bar (a voice call needs only its status and Mute) instead of under the problem. */
  interviewerInHeader?: boolean;
  phase?: string | null;
  serverOffsetMs?: number;
  /** Called after each run, so the interviewer can react. */
  onRun?: (run: TestRunResult) => void;
  /** Extra controls in the header, such as recording status. */
  headerExtras?: ReactNode;
  /** What the interviewer has on the board now, when it is newer than the session's copy. */
  board?: { shown: string; version: number };
  /** Called before ending, to stop voice and recording first. */
  beforeEnd?: () => Promise<void>;
}

export interface RoomTools {
  code: string;
  flushCode: () => Promise<void>;
}

export function Room({ session, onEnded, interviewer, phase, serverOffsetMs, onRun, headerExtras, beforeEnd, board, interviewerInHeader }: RoomProps) {
  const problem = session.problem!;
  const language = session.language!;
  const { code, setCode, flush, clearBackup } = useCodeSync(session.id, session.latestCode, problem.starterCode[language] ?? "");
  const [run, setRun] = useState<TestRunResult | null>(session.latestRun);
  const [running, setRunning] = useState<"examples" | "hidden" | "custom" | null>(null);
  const [customOpen, setCustomOpen] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const [ending, setEnding] = useState(false);
  // The spoken designs: the problem and the board sit on the left, and test results are a
  // one-line bar under the code that opens when a run has something to look at.
  const spoken = Boolean(session.engine);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // When the interviewer moves on to a new part: add that part's starting
  // function below the code already written, clear the old results and say so
  // on screen. The earlier solution is never replaced.
  const parts = problem.parts;
  const part = parts[parts.length - 1]!;
  const seenPart = useRef(part.index);
  const problemBox = useRef<HTMLDivElement>(null);
  const [announce, setAnnounce] = useState<number | null>(null);
  const latestCode = useRef(code);
  useEffect(() => {
    latestCode.current = code;
  }, [code]);
  useEffect(() => {
    const isNew = part.index > seenPart.current;
    seenPart.current = part.index;
    // Also on load: a reload right after the switch must not lose the new function.
    const now = latestCode.current;
    if (part.index > 0 && !now.includes(part.functionName)) setCode(`${now.trimEnd()}\n\n\n${part.starterCode[language] ?? ""}`);
    if (!isNew) return;
    setRun(null);
    setAnnounce(part.index);
    problemBox.current?.scrollTo({ top: 0 });
    const timer = window.setTimeout(() => setAnnounce(null), 8000);
    return () => window.clearTimeout(timer);
  }, [language, part, setCode]);
  const partLabel = part.index > 0 ? `part ${part.index + 1} ` : "";

  const runTests = async (kind: "examples" | "hidden" | "custom", input?: string[]) => {
    setRunning(kind);
    setError(null);
    setCustomError(null);
    try {
      const result = await api.runCode(session.id, code, kind, input);
      setRun(result);
      setDetailsOpen(kind === "custom" || Boolean(result.loadError) || result.passed < result.total);
      onRun?.(result);
    } catch (err) {
      (kind === "custom" ? setCustomError : setError)(errorMessage(err, "Couldn't run your code."));
    } finally {
      setRunning(null);
    }
  };

  const end = useCallback(
    async (confirmFirst: boolean) => {
      if (confirmFirst && !window.confirm("End the interview now? Your latest code will be graded.")) return;
      setEnding(true);
      setError(null);
      try {
        await beforeEnd?.();
        await flush();
        const ended = await api.endSession(session.id);
        clearBackup();
        onEnded(ended);
      } catch (err) {
        setError(errorMessage(err, "Couldn't end the interview."));
        setEnding(false);
      }
    },
    [beforeEnd, clearBackup, flush, onEnded, session.id],
  );
  const onExpire = useCallback(() => void end(false), [end]);
  const showDetails = customOpen || (detailsOpen && run !== null);

  return (
    <div className="flex h-[calc(100vh-5.5rem)] flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* The new voice designs have no fixed phases: the interviewer follows where the candidate is. */}
        {session.engine ? <span /> : <PhaseSteps mode={getMode(session.mode)} current={phase ?? session.phase} />}
        <div className="flex items-center gap-3">
          {interviewerInHeader && interviewer?.({ code, flushCode: flush })}
          {headerExtras}
          {session.deadlineAt && <Timer deadlineAt={session.deadlineAt} offsetMs={serverOffsetMs} onExpire={onExpire} />}
          <Button variant="outline" size="sm" disabled={ending} onClick={() => void end(true)}>
            {ending ? "Ending…" : "End interview"}
          </Button>
        </div>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      {announce !== null && (
        <div role="status" data-testid="part-banner" className="rounded-[10px] bg-accent/[.07] px-4 py-2.5 text-sm text-indigo-950 shadow-[inset_2px_0_0_var(--color-accent)]">
          <span className="font-semibold">Part {announce + 1}.</span> The problem on the left has a new part, and a starting function for it is at the bottom of your code. Your earlier solution is unchanged.
        </div>
      )}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr]">
        <div className="flex min-h-0 flex-col gap-3">
          <div ref={problemBox} className={cn("panel flex min-h-0 flex-col gap-4 overflow-y-auto p-5", spoken ? "flex-[5]" : "flex-1")}>
            <ProblemPanel problem={problem} passed={session.parts.map((p) => p.passed)} />
            {!interviewerInHeader && interviewer?.({ code, flushCode: flush })}
          </div>
          {/* The spoken designs: somewhere for examples that are hard to follow by ear, next to the problem they belong to. */}
          {spoken && (
            <div className="flex min-h-0 flex-[4] flex-col">
              <Board sessionId={session.id} shown={board?.shown ?? session.board.shown} version={board?.version ?? session.board.version} initialNotes={session.board.notes} readOnly={ending} />
            </div>
          )}
        </div>
        <div className="flex min-h-0 flex-col gap-3">
          <div className="min-h-0 flex-[3]">
            <CodeEditor language={language} value={code} onChange={setCode} readOnly={ending} />
          </div>
          <div className={cn("panel flex flex-col", !spoken ? "min-h-0 flex-[2]" : showDetails ? "max-h-[45%] min-h-0 shrink-0" : "shrink-0")}>
            <div className={cn("flex flex-wrap items-center gap-2 px-3 py-2.5", (!spoken || showDetails) && "hairline border-b")}>
              <Button size="sm" variant="outline" className="shrink-0 whitespace-nowrap" disabled={!!running || ending} onClick={() => void runTests("examples")}>
                {running === "examples" ? "Running…" : `Run ${partLabel}examples`}
              </Button>
              <Button size="sm" className="shrink-0 whitespace-nowrap" disabled={!!running || ending} onClick={() => void runTests("hidden")}>
                {running === "hidden" ? "Running…" : `Run ${partLabel}hidden tests`}
              </Button>
              {part.inputs.length > 0 && (
                <Button size="sm" variant="ghost" className="shrink-0 whitespace-nowrap" aria-expanded={customOpen} disabled={ending} onClick={() => setCustomOpen(!customOpen)}>
                  Custom test
                </Button>
              )}
              {spoken ? (
                <>
                  <span data-testid="run-summary" role="status" className={cn("ml-auto font-mono text-[11px]", !run ? "text-ink/45" : run.loadError || run.passed < run.total ? "font-bold text-amber-700" : "font-bold text-pass")}>
                    {run ? (run.loadError ? "Your code didn't load" : `${run.passed} of ${run.total} passed`) : "Not run yet"}
                  </span>
                  {run && !customOpen && (
                    <Button size="sm" variant="ghost" className="shrink-0" aria-expanded={showDetails} onClick={() => setDetailsOpen(!showDetails)}>
                      {showDetails ? "Hide details" : "Show details"}
                    </Button>
                  )}
                </>
              ) : (
                <span className="label ml-auto">Hidden tests include large inputs.</span>
              )}
            </div>
            {(!spoken || showDetails) && (
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                {customOpen && <CustomTest key={part.index} inputs={part.inputs} error={customError} running={running === "custom"} disabled={!!running || ending} onRun={(input) => void runTests("custom", input)} />}
                {run ? <TestResults run={run} /> : <p className="text-sm text-ink/50">Run your code to see results here.</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
