"use client";

import { CharacterSprite } from "@/components/review-studio/CharacterSprite";
import { SpeechBubble, type SpeechBubbleVariant } from "@/components/review-studio/SpeechBubble";
import type { PersonaId } from "@/lib/api/schemas";
import type { CharacterEmotion } from "@/lib/ui/character-asset";
import type { ReviewStudioState } from "@/lib/ui/emotion-map";

type VisualNovelPanelProps = {
  persona: PersonaId;
  emotion: CharacterEmotion;
  reviewState: ReviewStudioState;
  speakerName: string;
  bubbleContent: string;
  bubbleVariant?: SpeechBubbleVariant;
  isStreaming?: boolean;
  typewriterEnabled?: boolean;
  className?: string;
};

export function VisualNovelPanel({
  persona,
  emotion,
  reviewState,
  speakerName,
  bubbleContent,
  bubbleVariant = "default",
  isStreaming = false,
  typewriterEnabled = true,
  className = "",
}: VisualNovelPanelProps) {
  return (
    <section
      aria-label="Painel visual novel"
      className={`relative min-h-[480px] flex-1 ${className}`}
    >
      <div className="absolute bottom-0 right-0 z-0 flex justify-end">
        <CharacterSprite
          persona={persona}
          emotion={emotion}
          reviewState={reviewState}
          priority
        />
      </div>
      <div className="absolute bottom-8 left-0 right-[38%] z-10 max-w-xl">
        <SpeechBubble
          speakerName={speakerName}
          content={bubbleContent}
          variant={bubbleVariant}
          isStreaming={isStreaming}
          typewriterEnabled={typewriterEnabled}
        />
      </div>
    </section>
  );
}
