import type { ReportFeedback } from "@/lib/bedrock";

const CATEGORY_LABEL: Record<keyof ReportFeedback["rubric"], string> = {
  completeness: "Completeness",
  language_objectivity: "Language objectivity",
  legal_accuracy: "Legal accuracy",
  professional_clarity: "Professional clarity",
};

export function RubricBar({ feedback }: { feedback: ReportFeedback }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="font-semibold">Rubric</h2>
        <span className="text-sm text-slate-600">
          Score: <strong>{feedback.score}/100</strong>
        </span>
      </div>
      <ul className="grid sm:grid-cols-2 gap-2">
        {(Object.keys(feedback.rubric) as (keyof ReportFeedback["rubric"])[]).map((k) => {
          const cat = feedback.rubric[k];
          return (
            <li
              key={k}
              className={`rounded-md border p-3 text-sm ${
                cat.pass ? "border-emerald-300 bg-emerald-50" : "border-rose-300 bg-rose-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <strong>{CATEGORY_LABEL[k]}</strong>
                <span className={cat.pass ? "text-emerald-700" : "text-rose-700"}>
                  {cat.pass ? "Pass" : "Needs work"}
                </span>
              </div>
              <p className="mt-1 text-slate-700">{cat.note}</p>
            </li>
          );
        })}
      </ul>
      {feedback.summary ? (
        <p className="mt-3 text-sm text-slate-700">{feedback.summary}</p>
      ) : null}
    </div>
  );
}

export function AnnotatedReport({
  report,
  feedback,
}: {
  report: string;
  feedback: ReportFeedback;
}) {
  const paragraphs = report.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="space-y-4">
      {paragraphs.map((para, i) => {
        const notes = feedback.annotations.filter((a) => a.paragraph_index === i);
        return (
          <article key={i} className="rounded-md border border-[var(--border)] bg-white p-4">
            <p className="whitespace-pre-line">{para}</p>
            {notes.length > 0 ? (
              <ul className="mt-2 space-y-1">
                {notes.map((n, j) => (
                  <li key={j} className="text-xs rounded bg-slate-100 px-2 py-1">
                    <strong className="uppercase tracking-wide text-slate-500">{n.category.replace("_", " ")}</strong>{" "}
                    — {n.comment}
                  </li>
                ))}
              </ul>
            ) : null}
          </article>
        );
      })}
      {feedback.esl_coaching.length > 0 ? (
        <aside className="rounded-md border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900">
          <strong className="block text-xs uppercase tracking-wide text-sky-700 mb-1">
            Language coaching
          </strong>
          <ul className="space-y-1">
            {feedback.esl_coaching.map((c, i) => (
              <li key={i}>
                &ldquo;{c.phrase}&rdquo; → <strong>{c.suggested}</strong>. {c.why}
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </div>
  );
}
