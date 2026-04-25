"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print text-xs text-[var(--primary)] hover:underline"
    >
      Print this report
    </button>
  );
}
