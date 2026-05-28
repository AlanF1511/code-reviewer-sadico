import type { ErrorCode } from "@/lib/api/schemas";

/** Marcador em text/plain quando falha ocorre após o stream já ter iniciado (HTTP 200). */
export type StreamErrorCode = "TIMEOUT" | "GROQ_ERROR";

const MARKER_PATTERN = /<!--SADICO_ERROR:(TIMEOUT|GROQ_ERROR)-->/;

export function encodeStreamError(code: StreamErrorCode): string {
  return `\n\n<!--SADICO_ERROR:${code}-->`;
}

export function parseStreamError(text: string): StreamErrorCode | null {
  const match = text.match(MARKER_PATTERN);
  return match ? (match[1] as StreamErrorCode) : null;
}

export function stripStreamErrorMarker(text: string): string {
  return text.replace(MARKER_PATTERN, "").replace(/\n\n$/, "\n").trimEnd();
}

export function streamErrorToResponse(code: StreamErrorCode): {
  code: ErrorCode;
  message: string;
} {
  const messages: Record<StreamErrorCode, string> = {
    TIMEOUT: "A revisão demorou demais. Tente um snippet menor.",
    GROQ_ERROR: "O stream da revisão foi interrompido.",
  };
  return { code, message: messages[code] };
}
