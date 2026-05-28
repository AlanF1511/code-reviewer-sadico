"use client";

import Image from "next/image";
import { PERSONAS } from "@/lib/constants";
import type { PersonaId } from "@/lib/api/schemas";
import { characterSpriteSrc } from "@/lib/ui/character-asset";
import { resolveEmotion } from "@/lib/ui/emotion-map";

type PersonaSelectorProps = {
  value: PersonaId;
  onChange: (persona: PersonaId) => void;
  disabled?: boolean;
};

export function PersonaSelector({ value, onChange, disabled }: PersonaSelectorProps) {
  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled}>
      <legend className="text-sm font-medium text-[var(--vn-editor-text)]">
        Revisora
      </legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {PERSONAS.map((p) => {
          const selected = value === p.id;
          const thumbEmotion = resolveEmotion(p.id, "idle");
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange(p.id)}
              className={`flex items-center gap-3 rounded-lg border-2 p-3 text-left transition-all ${
                selected
                  ? "scale-[1.02] border-[var(--vn-accent-purple)] bg-[var(--vn-accent-purple-muted)]"
                  : "border-[var(--vn-border)] bg-[var(--vn-bg-panel)] hover:border-[var(--vn-accent-pink)]"
              }`}
              aria-pressed={selected}
            >
              <Image
                src={characterSpriteSrc(p.id, thumbEmotion)}
                alt=""
                width={64}
                height={96}
                className="h-16 w-11 shrink-0 object-contain object-bottom"
                unoptimized
              />
              <span>
                <span className="block font-semibold text-[var(--vn-editor-text)]">
                  {p.label}
                </span>
                <span className="block text-xs text-zinc-500">{p.tagline}</span>
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
