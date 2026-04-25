import type { ReportFeedback } from "@/lib/bedrock";

const CATEGORY_LABEL: Record<keyof ReportFeedback["rubric"], string> = {
  completeness: "Completeness",
  language_objectivity: "Language objectivity",
  legal_accuracy: "Legal accuracy",
  professional_clarity: "Professional clarity",
};

export function RubricBar({ feedback }: { feedback: ReportFeedback }) {
  return (
    <section className="panel">
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-3">
        <h2 className="!text-lg !mt-0 !mb-0">Rubric</h2>
        <span className="text-base text-[var(--foreground)]">
          Score: <strong>{feedback.score}/100</strong>
        </span>
      </div>
      <ul className="grid sm:grid-cols-2 gap-3 list-none p-0 m-0">
        {(Object.keys(feedback.rubric) as (keyof ReportFeedback["rubric"])[]).map((k) => {
          const cat = feedback.rubric[k];
          return (
            <li key={k} className={`alert ${cat.pass ? "alert-success" : "alert-danger"}`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <strong>{CATEGORY_LABEL[k]}</strong>
                <span className="text-sm font-bold">{cat.pass ? "Pass" : "Needs work"}</span>
              </div>
              <p className="mt-1 text-sm text-[var(--foreground)] m-0">{cat.note}</p>
            </li>
          );
        })}
      </ul>
      {feedback.summary ? (
        <p className="mt-3 text-base text-[var(--foreground)] m-0">{feedback.summary}</p>
      ) : null}
    </section>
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
          <article key={i} className="border border-[var(--border)] bg-white p-4 rounded-sm">
            <p className="whitespace-pre-line m-0">{para}</p>
            {notes.length > 0 ? (
              <ul className="mt-3 space-y-2 list-none p-0 m-0">
                {notes.map((n, j) => (
                  <li key={j} className="bg-[var(--surface-muted)] px-3 py-2 text-sm rounded-sm">
                    <strong className="capitalize">{n.category.replace("_", " ")}</strong> —{" "}
                    {n.comment}
                  </li>
                ))}
              </ul>
            ) : null}
          </article>
        );
      })}
      {feedback.esl_coaching.length > 0 ? (
        <aside className="alert alert-info">
          <strong className="alert-title">Language coaching</strong>
          <ul className="space-y-1 list-disc pl-5 m-0 text-sm">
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
