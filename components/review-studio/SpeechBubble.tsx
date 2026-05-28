"use client";

import { TypewriterText } from "@/components/review-studio/TypewriterText";

export type SpeechBubbleVariant = "default" | "error" | "empty";

type SpeechBubbleProps = {
  speakerName: string;
  content: string;
  variant?: SpeechBubbleVariant;
  isStreaming?: boolean;
  typewriterEnabled?: boolean;
  className?: string;
};

export function SpeechBubble({
  speakerName,
  content,
  variant = "default",
  isStreaming = false,
  typewriterEnabled = true,
  className = "",
}: SpeechBubbleProps) {
  const borderClass =
    variant === "error"
      ? "border-[var(--vn-error)]"
      : "border-[var(--vn-bubble-border)]";

  return (
    <div
      role="region"
      aria-label={`Diálogo de ${speakerName}`}
      aria-live="polite"
      aria-busy={isStreaming}
      className={`relative rounded-[var(--vn-radius-bubble)] border-2 bg-[var(--vn-bubble-bg)] px-5 pb-5 pt-10 shadow-lg ${borderClass} ${className}`}
    >
      <div
        className="absolute -top-3 left-4 rounded-md px-3 py-1 text-sm font-semibold text-white"
        style={{ background: "var(--vn-bubble-name-bg)" }}
      >
        {speakerName}
      </div>
      <TypewriterText
        text={content}
        enabled={typewriterEnabled && !isStreaming}
        isComplete={!isStreaming}
        className="whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--vn-bubble-text)]"
      />
      {isStreaming && (
        <p className="mt-2 text-sm text-[var(--vn-accent-pink)]" aria-hidden>
          digitando…
        </p>
      )}
    </div>
  );
}
