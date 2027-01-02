import { LANGUAGE_LABELS, type Language } from "@interviewer/shared";
import { PICKABLE_LANGUAGES } from "@/lib/start";
import { Select } from "./ui/field";

/** The page's language: interviews started from it use this one where the problem allows. */
export function LanguageSelect({ value, onChange }: { value: Language | undefined; onChange: (language: Language) => void }) {
  if (PICKABLE_LANGUAGES.length === 0) return null;
  return (
    <Select aria-label="Language" className="w-36" value={value} onChange={(e) => onChange(e.target.value as Language)}>
      {PICKABLE_LANGUAGES.map((l) => (
        <option key={l} value={l}>
          {LANGUAGE_LABELS[l]}
        </option>
      ))}
    </Select>
  );
}
