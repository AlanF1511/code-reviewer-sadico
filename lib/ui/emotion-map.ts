import type { ErrorCode, PersonaId } from "@/lib/api/schemas";
import type { CharacterEmotion } from "@/lib/ui/character-asset";

export type ReviewStudioState = "idle" | "loading" | "success" | "error";

export type EmotionContext = {
  codeAccepted?: boolean;
  errorCode?: ErrorCode;
};

const matrix: Record<
  PersonaId,
  Record<ReviewStudioState, CharacterEmotion>
> = {
  akari: {
    idle: "normal",
    loading: "brava",
    success: "normal",
    error: "triste",
  },
  hina: {
    idle: "maldosa",
    loading: "maldosa",
    success: "maldosa",
    error: "brava",
  },
  alice: {
    idle: "normal",
    loading: "normal",
    success: "maldosa",
    error: "brava",
  },
};

export function resolveEmotion(
  persona: PersonaId,
  reviewState: ReviewStudioState,
  ctx: EmotionContext = {}
): CharacterEmotion {
  let emotion = matrix[persona][reviewState];

  if (reviewState === "success") {
    if (persona === "akari") emotion = ctx.codeAccepted ? "triste" : "normal";
    if (persona === "hina") emotion = ctx.codeAccepted ? "normal" : "maldosa";
    if (persona === "alice") emotion = ctx.codeAccepted ? "normal" : "maldosa";
  }

  if (reviewState === "error") {
    if (ctx.errorCode === "RATE_LIMIT_EXCEEDED" && persona === "akari") {
      emotion = "brava";
    }
    if (ctx.errorCode === "TIMEOUT") {
      emotion = persona === "alice" ? "brava" : "triste";
    }
  }

  if (reviewState === "loading" && persona === "akari") {
    emotion = "brava";
  }

  return emotion;
}

export const PLACEHOLDER_LINES: Record<
  PersonaId,
  Record<"idle" | "loading" | "error", string>
> = {
  akari: {
    idle: "Não me faça esperar à toa. Cola o código.",
    loading: "Analisando essa abominação… não olhe pra mim.",
    error: "I-isso não foi culpa minha! Tenta de novo.",
  },
  hina: {
    idle: "O trono aguarda sua vergonha. Cole o snippet.",
    loading: "Contemplando o fracasso. Fique quieto.",
    error: "Até o servidor recusou sua mediocridade.",
  },
  alice: {
    idle: "Aguardando input.",
    loading: "Processando.",
    error: "Falha. Tente quando aprender a enviar dados válidos.",
  },
};

export const VALIDATION_LINES: Record<PersonaId, { empty: string; overflow: string }> = {
  akari: {
    empty: "V-você não colou nada! Não perca meu tempo.",
    overflow: "Isso é grande demais. Divide esse monstro em pedaços menores.",
  },
  hina: {
    empty: "Vazio? Até para falhar você é medíocre.",
    overflow: "Oito mil caracteres é o limite da sua vergonha. Corte.",
  },
  alice: {
    empty: "Snippet vazio. Previsível.",
    overflow: "Limite: 8000 caracteres. Reduza.",
  },
};

export function detectCodeAccepted(response: string): boolean {
  const lower = response.toLowerCase();
  return (
    lower.includes("não está horrível") ||
    lower.includes("nao está horrível") ||
    lower.includes("não está tão ruim") ||
    lower.includes("sem problemas graves") ||
    lower.includes("não encontrei problemas") ||
    lower.includes("código aceitável")
  );
}
