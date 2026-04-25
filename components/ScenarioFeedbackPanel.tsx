import type { ScenarioFeedback } from "@/lib/bedrock";

export function ScenarioFeedbackPanel({ feedback }: { feedback: ScenarioFeedback }) {
  return (
    <section
      className={`alert ${feedback.sufficient ? "alert-success" : "alert-warning"}`}
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between flex-wrap gap-2 mb-2">
        <strong className="alert-title m-0">
          {feedback.sufficient ? "Solid response" : "Needs more"}
        </strong>
        <span className="text-sm text-[var(--muted-text)]">
          Score: <strong>{feedback.score}/100</strong>
        </span>
      </div>
      <p className="text-base m-0">{feedback.summary}</p>

      <div className="mt-3 grid sm:grid-cols-3 gap-2 text-sm">
        <Pill label="Asked clarifying" value={feedback.asked_clarifying} />
        <Pill label="Identified role" value={feedback.identified_role} />
        <Pill label="Professional tone" value={feedback.professional_tone} />
      </div>

      {feedback.strengths.length > 0 ? (
        <div className="mt-3">
          <h4 className="!text-sm font-bold !mt-0 !mb-1">Strengths</h4>
          <ul className="list-disc pl-5 text-sm m-0">
            {feedback.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {feedback.improvements.length > 0 ? (
        <div className="mt-3">
          <h4 className="!text-sm font-bold !mt-0 !mb-1">How to improve</h4>
          <ul className="list-disc pl-5 text-sm m-0">
            {feedback.improvements.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {feedback.esl_coaching.length > 0 ? (
        <aside className="mt-3 alert alert-info">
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
    </section>
  );
}

function Pill({ label, value }: { label: string; value: boolean }) {
  return (
    <span
      className={`border-l-[6px] bg-white border border-[var(--border)] px-3 py-2 text-sm rounded-sm ${
        value ? "border-l-[var(--success)]" : "border-l-[var(--error)]"
      }`}
    >
      <strong>{label}:</strong> {value ? "Yes" : "No"}
    </span>
  );
}
