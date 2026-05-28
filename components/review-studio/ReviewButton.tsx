"use client";

type ReviewButtonProps = {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
};

export function ReviewButton({
  onClick,
  disabled,
  loading,
  label = "Revisar",
}: ReviewButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading}
      className="inline-flex h-12 min-w-[140px] items-center justify-center gap-2 rounded-lg px-6 text-base font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
      style={{
        background: "linear-gradient(135deg, var(--vn-accent-pink), var(--vn-accent-purple))",
        boxShadow: "var(--vn-shadow-glow-pink)",
      }}
    >
      {loading && (
        <span
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          aria-hidden
        />
      )}
      {label}
    </button>
  );
}
