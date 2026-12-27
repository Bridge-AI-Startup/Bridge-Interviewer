import type { PublicPart } from "@interviewer/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText, Input, Label } from "@/components/ui/field";

/** One test the candidate writes. The result shows the right answer beside theirs. */
export function CustomTest({ inputs, error, running, disabled, onRun }: { inputs: PublicPart["inputs"]; error: string | null; running: boolean; disabled: boolean; onRun: (input: string[]) => void }) {
  const [values, setValues] = useState(() => inputs.map((input) => input.example));
  return (
    <form
      aria-label="Custom test"
      className="hairline mb-3 space-y-3 border-b pb-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!disabled) onRun(values);
      }}
    >
      {inputs.map((input, i) => (
        <div key={input.name}>
          <Label htmlFor={`custom-${input.name}`}>{input.name}</Label>
          <Input
            id={`custom-${input.name}`}
            className="font-mono text-xs"
            autoComplete="off"
            spellCheck={false}
            value={values[i]}
            onChange={(e) => setValues(values.map((v, j) => (j === i ? e.target.value : v)))}
          />
        </div>
      ))}
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="sm" disabled={disabled}>
        {running ? "Running…" : "Run custom test"}
      </Button>
    </form>
  );
}
