"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ReportFeedback } from "@/lib/bedrock";
import { RubricBar, AnnotatedReport } from "@/components/AnnotatedFeedback";

const DRAFT_KEY = "guardready.report.draft";

export function ReportEditor({
  facts,
  scenarioId,
}: {
  facts: string;
  scenarioId: string | null;
}) {
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState<ReportFeedback | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [submitCount, setSubmitCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const autosaveRef = useRef<number | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(DRAFT_KEY);
    // Hydrate from localStorage after mount so SSR markup matches initial client render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved) setDraft(saved);
  }, []);

  useEffect(() => {
    if (autosaveRef.current) window.clearTimeout(autosaveRef.current);
    autosaveRef.current = window.setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, draft);
      setSavedAt(new Date());
    }, 800);
    return () => {
      if (autosaveRef.current) window.clearTimeout(autosaveRef.current);
    };
  }, [draft]);

  async function submit(isFinal: boolean) {
    setSubmitting(true);
    try {
      const res = await fetch("/api/evaluate/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          facts,
          report: draft,
          scenarioId,
          submissionId,
          isFinal,
        }),
      });
      const data = (await res.json()) as { submissionId: string; feedback: ReportFeedback };
      setFeedback(data.feedback);
      setSubmissionId(data.submissionId);
      setSubmitCount((n) => n + 1);
      if (isFinal) {
        localStorage.removeItem(DRAFT_KEY);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const wordCount = draft.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <label htmlFor="report-text" className="block font-semibold">
          Your incident report
        </label>
        <textarea
          id="report-text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={14}
          className="w-full rounded-md border border-[var(--border)] p-3 font-mono text-sm leading-relaxed"
          placeholder="On April 24, 2026 at approximately 20:14, while on patrol at…"
          disabled={submitCount >= 2}
        />
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600" aria-live="polite">
          <span>{wordCount} words</span>
          <span>·</span>
          <span>Aim for 150–400 words</span>
          <span>·</span>
          <span>{savedAt ? `Auto-saved ${savedAt.toLocaleTimeString()}` : "Auto-save active"}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {submitCount === 0 ? (
            <button
              type="button"
              disabled={submitting || draft.trim().length === 0}
              onClick={() => submit(false)}
              className="rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              {submitting ? "Grading…" : "Submit for review"}
            </button>
          ) : submitCount === 1 ? (
            <button
              type="button"
              disabled={submitting || draft.trim().length === 0}
              onClick={() => submit(true)}
              className="rounded-md bg-[var(--accent)] text-white px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              {submitting ? "Grading…" : "Submit final version"}
            </button>
          ) : (
            <span className="text-sm text-slate-600">Final submission complete.</span>
          )}
          {submissionId && submitCount >= 2 ? (
            <Link
              href={`/report/${submissionId}/summary`}
              className="rounded-md border border-[var(--border)] bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              View printable summary →
            </Link>
          ) : null}
        </div>
      </article>

      {feedback ? (
        <div className="space-y-4">
          <RubricBar feedback={feedback} />
          <AnnotatedReport report={draft} feedback={feedback} />
          {submitCount === 1 ? (
            <p className="text-xs text-slate-600">
              Edit your report above and submit one more time to lock in your final score.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
