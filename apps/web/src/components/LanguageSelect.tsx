import { GENERAL_LANGUAGES, LANGUAGE_LABELS, type Language } from "@interviewer/shared";
import { Select } from "./ui/field";

/** The language to interview in. Problems that need another one say so. */
export function LanguageSelect({ value, onChange, className }: { value: Language; onChange: (language: Language) => void; className?: string }) {
  return (
    <Select aria-label="Interview language" className={className} value={value} onChange={(e) => onChange(e.target.value as Language)}>
      {GENERAL_LANGUAGES.map((l) => (
        <option key={l} value={l}>
          {LANGUAGE_LABELS[l]}
        </option>
      ))}
    </Select>
  );
}
