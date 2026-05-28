"use client";

import { useCallback, useMemo, useState } from "react";
import { ReviewStudioLayout } from "@/components/review-studio/ReviewStudioLayout";
import { CodeEditor } from "@/components/review-studio/CodeEditor";
import { LanguageSelect } from "@/components/review-studio/LanguageSelect";
import { PersonaSelector } from "@/components/review-studio/PersonaSelector";
import { ReviewButton } from "@/components/review-studio/ReviewButton";
import { VisualNovelPanel } from "@/components/review-studio/VisualNovelPanel";
import { MAX_SNIPPET_CHARS, PERSONA_DISPLAY } from "@/lib/constants";
import type { Language, PersonaId } from "@/lib/api/schemas";
import {
  detectCodeAccepted,
  PLACEHOLDER_LINES,
  resolveEmotion,
  VALIDATION_LINES,
  type EmotionContext,
  type ReviewStudioState,
} from "@/lib/ui/emotion-map";
import { streamReview, ReviewApiError } from "@/hooks/useReviewStream";
import type { SpeechBubbleVariant } from "@/components/review-studio/SpeechBubble";

export function ReviewStudio() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState<Language>("typescript");
  const [persona, setPersona] = useState<PersonaId>("hina");
  const [reviewState, setReviewState] = useState<ReviewStudioState>("idle");
  const [bubbleContent, setBubbleContent] = useState("");
  const [emotionCtx, setEmotionCtx] = useState<EmotionContext>({});
  const [isStreaming, setIsStreaming] = useState(false);
  const [editorError, setEditorError] = useState<string | undefined>();

  const validationIssue = useMemo(() => {
    if (!code.trim()) return "empty" as const;
    if (code.length > MAX_SNIPPET_CHARS) return "overflow" as const;
    return null;
  }, [code]);

  const canSubmit = !validationIssue && reviewState !== "loading";

  const emotion = resolveEmotion(persona, reviewState, emotionCtx);

  const bubbleVariant: SpeechBubbleVariant =
    reviewState === "error" ? "error" : reviewState === "idle" ? "empty" : "default";

  const displayBubble = useMemo(() => {
    if (reviewState === "loading" && !bubbleContent) {
      return PLACEHOLDER_LINES[persona].loading;
    }
    if (reviewState === "idle" && !bubbleContent) {
      return PLACEHOLDER_LINES[persona].idle;
    }
    if (reviewState === "error" && bubbleContent) {
      return bubbleContent;
    }
    if (validationIssue && reviewState === "idle") {
      return validationIssue === "empty"
        ? VALIDATION_LINES[persona].empty
        : VALIDATION_LINES[persona].overflow;
    }
    return bubbleContent || PLACEHOLDER_LINES[persona].idle;
  }, [reviewState, bubbleContent, persona, validationIssue]);

  const handlePersonaChange = (next: PersonaId) => {
    setPersona(next);
    if (reviewState === "idle") {
      setBubbleContent("");
      setEmotionCtx({});
    }
  };

  const handleReview = useCallback(async () => {
    if (validationIssue) {
      setEditorError(
        validationIssue === "empty"
          ? VALIDATION_LINES[persona].empty
          : VALIDATION_LINES[persona].overflow
      );
      setBubbleContent(
        validationIssue === "empty"
          ? VALIDATION_LINES[persona].empty
          : VALIDATION_LINES[persona].overflow
      );
      return;
    }

    setEditorError(undefined);
    setReviewState("loading");
    setEmotionCtx({});
    setBubbleContent(PLACEHOLDER_LINES[persona].loading);
    setIsStreaming(true);

    const controller = new AbortController();

    try {
      const full = await streamReview(
        { code: code.trim(), language, persona },
        (accumulated) => {
          setBubbleContent(accumulated);
        },
        controller.signal
      );

      const codeAccepted = detectCodeAccepted(full);
      setEmotionCtx({ codeAccepted });
      setReviewState("success");
      setBubbleContent(full);
    } catch (err) {
      setReviewState("error");
      if (err instanceof ReviewApiError) {
        setEmotionCtx({ errorCode: err.payload.error.code });
        setBubbleContent(err.payload.error.message);
      } else if (err instanceof Error && err.name === "AbortError") {
        setEmotionCtx({ errorCode: "TIMEOUT" });
        setBubbleContent(PLACEHOLDER_LINES[persona].error);
      } else {
        setEmotionCtx({});
        setBubbleContent(PLACEHOLDER_LINES[persona].error);
      }
    } finally {
      setIsStreaming(false);
    }
  }, [code, language, persona, validationIssue]);

  return (
    <ReviewStudioLayout
      header={
        <header className="border-b border-[var(--vn-border)] px-6 py-4">
          <h1 className="bg-gradient-to-r from-[var(--vn-accent-pink)] to-[var(--vn-accent-purple)] bg-clip-text text-2xl font-bold text-transparent">
            Code Reviewer Sádico
          </h1>
          <p className="mt-1 text-sm text-zinc-500">Review Studio — visual novel de dev tool</p>
        </header>
      }
      main={
        <div className="flex flex-col gap-5 rounded-xl border border-[var(--vn-border)] bg-[var(--vn-bg-panel)] p-5">
          <CodeEditor
            value={code}
            onChange={(v) => {
              setCode(v);
              setEditorError(undefined);
            }}
            disabled={reviewState === "loading"}
            language={language}
            errorMessage={editorError}
            aria-invalid={!!validationIssue}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <LanguageSelect
              value={language}
              onChange={setLanguage}
              disabled={reviewState === "loading"}
            />
          </div>
          <PersonaSelector
            value={persona}
            onChange={handlePersonaChange}
            disabled={reviewState === "loading"}
          />
          <ReviewButton
            onClick={handleReview}
            disabled={!canSubmit}
            loading={reviewState === "loading"}
          />
        </div>
      }
      vnPanel={
        <VisualNovelPanel
          persona={persona}
          emotion={emotion}
          reviewState={reviewState}
          speakerName={PERSONA_DISPLAY[persona]}
          bubbleContent={displayBubble}
          bubbleVariant={bubbleVariant}
          isStreaming={isStreaming}
          typewriterEnabled
        />
      }
    />
  );
}
