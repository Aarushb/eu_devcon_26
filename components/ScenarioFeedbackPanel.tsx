import type { ScenarioFeedback } from "@/lib/bedrock";

export function ScenarioFeedbackPanel({ feedback }: { feedback: ScenarioFeedback }) {
  return (
    <section
      className={`rounded-xl border p-4 ${
        feedback.sufficient
          ? "border-emerald-300 bg-emerald-50"
          : "border-amber-300 bg-amber-50"
      }`}
      aria-live="polite"
    >
      <div className="flex items-baseline justify-between mb-2">
        <h3 className="font-semibold">
          {feedback.sufficient ? "Solid response" : "Needs more"}
        </h3>
        <span className="text-sm text-slate-600">Score: {feedback.score}/100</span>
      </div>
      <p className="text-sm">{feedback.summary}</p>

      <div className="mt-3 grid sm:grid-cols-3 gap-2 text-xs">
        <Pill label="Asked clarifying" value={feedback.asked_clarifying} />
        <Pill label="Identified role" value={feedback.identified_role} />
        <Pill label="Professional tone" value={feedback.professional_tone} />
      </div>

      {feedback.strengths.length > 0 ? (
        <div className="mt-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Strengths</h4>
          <ul className="list-disc list-inside text-sm text-slate-700">
            {feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      ) : null}
      {feedback.improvements.length > 0 ? (
        <div className="mt-3">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            How to improve
          </h4>
          <ul className="list-disc list-inside text-sm text-slate-700">
            {feedback.improvements.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      ) : null}

      {feedback.esl_coaching.length > 0 ? (
        <aside className="mt-3 rounded-md border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900">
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
    </section>
  );
}

function Pill({ label, value }: { label: string; value: boolean }) {
  return (
    <span
      className={`rounded-md border px-2 py-1 text-center ${
        value
          ? "border-emerald-300 bg-emerald-100 text-emerald-800"
          : "border-rose-300 bg-rose-100 text-rose-800"
      }`}
    >
      {label}: {value ? "Yes" : "No"}
    </span>
  );
}
