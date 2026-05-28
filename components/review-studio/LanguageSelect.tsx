"use client";

import { LANGUAGES } from "@/lib/constants";
import type { Language } from "@/lib/api/schemas";

type LanguageSelectProps = {
  value: Language;
  onChange: (language: Language) => void;
  disabled?: boolean;
};

export function LanguageSelect({ value, onChange, disabled }: LanguageSelectProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="language-select" className="text-sm font-medium text-[var(--vn-editor-text)]">
        Linguagem
      </label>
      <select
        id="language-select"
        value={value}
        onChange={(e) => onChange(e.target.value as Language)}
        disabled={disabled}
        className="rounded-lg border border-[var(--vn-border)] bg-[var(--vn-bg-panel)] px-3 py-2 text-sm text-[var(--vn-editor-text)] outline-none focus:ring-2 focus:ring-[var(--vn-accent-purple)] disabled:opacity-60"
      >
        {LANGUAGES.map((lang) => (
          <option key={lang.value} value={lang.value}>
            {lang.label}
          </option>
        ))}
      </select>
    </div>
  );
}
