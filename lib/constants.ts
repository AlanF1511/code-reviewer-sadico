import type { Language, PersonaId } from "@/lib/api/schemas";

export const MAX_SNIPPET_CHARS = 8000;

export const LANGUAGES: readonly { value: Language; label: string }[] = [
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "java", label: "Java" },
  { value: "csharp", label: "C#" },
  { value: "go", label: "Go" },
  { value: "sql", label: "SQL" },
  { value: "html_css", label: "HTML/CSS" },
  { value: "other", label: "Outro / Auto" },
] as const;

export const PERSONAS: readonly {
  id: PersonaId;
  label: string;
  tagline: string;
}[] = [
  { id: "akari", label: "Akari", tagline: "Tsundere clássica" },
  { id: "hina", label: "Hina", tagline: "Kamidere arrogante" },
  { id: "alice", label: "Alice", tagline: "Sarcástica e fria" },
] as const;

export const PERSONA_DISPLAY: Record<PersonaId, string> = {
  akari: "Akari",
  hina: "Hina",
  alice: "Alice",
};
