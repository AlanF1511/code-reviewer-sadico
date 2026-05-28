"use client";

import { useEffect, useState } from "react";

type TypewriterTextProps = {
  text: string;
  enabled: boolean;
  isComplete?: boolean;
  charsPerTick?: number;
  tickMs?: number;
  className?: string;
};

function TypewriterAnimator({
  text,
  charsPerTick,
  tickMs,
  className,
}: {
  text: string;
  charsPerTick: number;
  tickMs: number;
  className?: string;
}) {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    let count = 0;
    const id = window.setInterval(() => {
      count = Math.min(count + charsPerTick, text.length);
      setVisibleCount(count);
      if (count >= text.length) window.clearInterval(id);
    }, tickMs);
    return () => window.clearInterval(id);
  }, [text, charsPerTick, tickMs]);

  return <div className={className}>{text.slice(0, visibleCount)}</div>;
}

export function TypewriterText({
  text,
  enabled,
  isComplete = true,
  charsPerTick = 4,
  tickMs = 12,
  className,
}: TypewriterTextProps) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const animating = enabled && isComplete && !reducedMotion && text.length > 0;

  if (!animating) {
    return <div className={className}>{text}</div>;
  }

  return (
    <TypewriterAnimator
      key={text}
      text={text}
      charsPerTick={charsPerTick}
      tickMs={tickMs}
      className={className}
    />
  );
}
