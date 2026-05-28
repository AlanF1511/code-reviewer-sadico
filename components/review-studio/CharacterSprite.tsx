"use client";

import Image from "next/image";
import type { PersonaId } from "@/lib/api/schemas";
import type { CharacterEmotion } from "@/lib/ui/character-asset";
import { characterSpriteSrc } from "@/lib/ui/character-asset";
import type { ReviewStudioState } from "@/lib/ui/emotion-map";

type CharacterSpriteProps = {
  persona: PersonaId;
  emotion: CharacterEmotion;
  reviewState: ReviewStudioState;
  priority?: boolean;
  className?: string;
};

export function CharacterSprite({
  persona,
  emotion,
  reviewState,
  priority = false,
  className = "",
}: CharacterSpriteProps) {
  const src = characterSpriteSrc(persona, emotion);
  const loadingGlow = reviewState === "loading";

  return (
    <div
      className={`pointer-events-none relative transition-opacity duration-200 motion-reduce:transition-none ${className}`}
      style={
        loadingGlow
          ? { filter: "drop-shadow(0 0 24px var(--vn-accent-purple-muted))" }
          : undefined
      }
    >
      <Image
        key={`${persona}-${emotion}`}
        src={src}
        alt={`${persona}, expressão ${emotion}`}
        width={480}
        height={720}
        priority={priority}
        className="h-auto max-h-[min(72vh,520px)] w-auto max-w-full object-contain object-bottom"
        unoptimized
      />
    </div>
  );
}
