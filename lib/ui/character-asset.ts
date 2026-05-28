import type { PersonaId } from "@/lib/api/schemas";

export type CharacterEmotion = "normal" | "brava" | "triste" | "maldosa";

export function characterSpriteSrc(
  persona: PersonaId,
  emotion: CharacterEmotion
): string {
  return `/characters/${persona}/${emotion}.png`;
}
