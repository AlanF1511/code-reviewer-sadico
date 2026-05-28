import "server-only";

import type { ReviewRequest } from "@/lib/api/schemas";
import { BASE_SYSTEM_PROMPT } from "@/lib/prompts/base";
import { AKARI_PERSONA_PROMPT } from "@/lib/prompts/akari";
import { HINA_PERSONA_PROMPT } from "@/lib/prompts/hina";
import { ALICE_PERSONA_PROMPT } from "@/lib/prompts/alice";

const PERSONA_PROMPTS = {
  akari: AKARI_PERSONA_PROMPT,
  hina: HINA_PERSONA_PROMPT,
  alice: ALICE_PERSONA_PROMPT,
} as const;

const LANGUAGE_LABELS: Record<ReviewRequest["language"], string> = {
  javascript: "JavaScript",
  typescript: "TypeScript",
  python: "Python",
  java: "Java",
  csharp: "C#",
  go: "Go",
  sql: "SQL",
  html_css: "HTML/CSS",
  other: "Outro/Auto",
};

export function buildMessages(data: ReviewRequest) {
  const system = `${BASE_SYSTEM_PROMPT}\n\n${PERSONA_PROMPTS[data.persona]}`;
  const user = `Linguagem declarada: ${LANGUAGE_LABELS[data.language]}

Analise o snippet abaixo e responda na estrutura obrigatória.

\`\`\`
${data.code}
\`\`\``;

  return [
    { role: "system" as const, content: system },
    { role: "user" as const, content: user },
  ];
}
