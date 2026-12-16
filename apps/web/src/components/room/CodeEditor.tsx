import Editor from "@monaco-editor/react";
import type { Language } from "@interviewer/shared";

export function CodeEditor({ language, value, onChange, readOnly = false }: { language: Language; value: string; onChange: (value: string) => void; readOnly?: boolean }) {
  return (
    <div className="h-full min-h-[240px] overflow-hidden rounded-lg border border-stone-200" data-testid="code-editor">
      <Editor
        language={language}
        value={value}
        onChange={(v) => onChange(v ?? "")}
        loading={<div className="p-4 text-sm text-stone-500">Loading editor…</div>}
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          scrollBeyondLastLine: false,
          tabSize: language === "python" ? 4 : 2,
          automaticLayout: true,
          readOnly,
          wordWrap: "on",
        }}
      />
    </div>
  );
}
