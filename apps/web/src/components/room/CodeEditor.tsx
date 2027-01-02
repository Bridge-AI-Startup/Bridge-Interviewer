import Editor, { type OnMount } from "@monaco-editor/react";
import type { Language } from "@interviewer/shared";
import { useEffect, useLayoutEffect, useRef } from "react";

export function CodeEditor({ language, value, onChange, readOnly = false }: { language: Language; value: string; onChange?: (value: string) => void; readOnly?: boolean }) {
  const editor = useRef<Parameters<OnMount>[0] | null>(null);
  const scrollTop = useRef(0);
  // While read-only, the library replaces the whole text on each change, which jumps to the top.
  // Layout effects run before its update and effects after, so the position is kept across it.
  useLayoutEffect(() => {
    scrollTop.current = editor.current?.getScrollTop() ?? 0;
  }, [value]);
  useEffect(() => {
    if (readOnly) editor.current?.setScrollTop(scrollTop.current);
  }, [value, readOnly]);

  return (
    <div className="h-full min-h-[240px] panel overflow-hidden pt-2" data-testid="code-editor">
      <Editor
        language={language}
        value={value}
        onChange={(v) => onChange?.(v ?? "")}
        onMount={(e) => {
          editor.current = e;
        }}
        loading={<div className="p-4 label">Loading editor…</div>}
        options={{
          minimap: { enabled: false },
          fontSize: 13.5,
          fontFamily: '"JetBrains Mono", ui-monospace, Menlo, monospace',
          fontLigatures: false,
          lineHeight: 23,
          scrollBeyondLastLine: false,
          tabSize: language === "python" || language === "java" || language === "cpp" ? 4 : 2,
          automaticLayout: true,
          readOnly,
          wordWrap: "on",
        }}
      />
    </div>
  );
}
