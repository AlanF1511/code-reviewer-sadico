import { z } from "zod";

export const PersonaIdSchema = z.enum(["akari", "hina", "alice"]);
export const LanguageSchema = z.enum([
  "javascript",
  "typescript",
  "python",
  "java",
  "csharp",
  "go",
  "sql",
  "html_css",
  "other",
]);

export const ReviewRequestSchema = z.object({
  code: z.string().min(1).max(8000),
  language: LanguageSchema,
  persona: PersonaIdSchema,
});

export const ErrorCodeSchema = z.enum([
  "VALIDATION_ERROR",
  "RATE_LIMIT_EXCEEDED",
  "GROQ_ERROR",
  "TIMEOUT",
  "INTERNAL_ERROR",
]);

export const ErrorResponseSchema = z.object({
  error: z.object({
    code: ErrorCodeSchema,
    message: z.string(),
    retryAfterSeconds: z.number().optional(),
  }),
});

export type PersonaId = z.infer<typeof PersonaIdSchema>;
export type Language = z.infer<typeof LanguageSchema>;
export type ReviewRequest = z.infer<typeof ReviewRequestSchema>;
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
