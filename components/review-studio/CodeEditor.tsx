"use client";

import { MAX_SNIPPET_CHARS } from "@/lib/constants";
import type { Language } from "@/lib/api/schemas";

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  language: Language;
  errorMessage?: string;
  "aria-invalid"?: boolean;
};

export function CodeEditor({
  value,
  onChange,
  disabled,
  language,
  errorMessage,
  "aria-invalid": ariaInvalid,
}: CodeEditorProps) {
  const nearLimit = value.length > MAX_SNIPPET_CHARS * 0.9;
  const overLimit = value.length > MAX_SNIPPET_CHARS;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="code-snippet" className="text-sm font-medium text-[var(--vn-editor-text)]">
        Snippet de código
      </label>
      <textarea
        id="code-snippet"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-invalid={ariaInvalid ?? overLimit}
        aria-describedby="char-counter code-error"
        placeholder="// Cole seu código aqui…"
        spellCheck={false}
        className="min-h-[280px] w-full resize-y rounded-lg border border-[var(--vn-border)] bg-[var(--vn-editor-bg)] p-4 font-mono text-sm leading-relaxed text-[var(--vn-editor-text)] caret-[var(--vn-editor-caret)] outline-none focus:ring-2 focus:ring-[var(--vn-accent-purple)] disabled:opacity-60"
      />
      <div className="flex items-start justify-between gap-4">
        <p
          id="char-counter"
          className={`text-xs ${nearLimit ? "text-[var(--vn-accent-pink)]" : "text-zinc-500"}`}
        >
          {value.length.toLocaleString("pt-BR")} / {MAX_SNIPPET_CHARS.toLocaleString("pt-BR")}
        </p>
        <p className="text-xs text-zinc-500">Linguagem: {language}</p>
      </div>
      {errorMessage && (
        <p id="code-error" className="text-sm text-[var(--vn-error)]" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
