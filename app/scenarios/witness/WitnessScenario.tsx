"use client";

import Link from "next/link";
import { useState } from "react";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import { ScenarioFeedbackPanel } from "@/components/ScenarioFeedbackPanel";
import type { ScenarioStage } from "@/lib/db/schema";
import type { ScenarioFeedback } from "@/lib/bedrock";

type Props = {
  scenarioId: string;
  scene?: string;
  openingSpeech?: string;
  facts: Record<string, string>;
  imageFile: string | null;
  videoFile: string | null;
  stages: ScenarioStage[];
};

export function WitnessScenario({
  scenarioId,
  scene,
  openingSpeech,
  facts,
  imageFile,
  videoFile,
  stages,
}: Props) {
  const [stageIdx, setStageIdx] = useState(0);
  const [response, setResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbacks, setFeedbacks] = useState<ScenarioFeedback[]>([]);
  const [done, setDone] = useState(false);

  const stage = stages[stageIdx];

  async function submit() {
    if (!response.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/evaluate/scenario", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          stagePrompt: stage.prompt,
          expectations: stage.expectations,
          studentResponse: response,
        }),
      });
      const fb = (await res.json()) as ScenarioFeedback;
      setFeedbacks((prev) => [...prev, fb]);
      const isLast = stageIdx >= stages.length - 1;
      if (!fb.sufficient && !isLast) {
        setStageIdx(stageIdx + 1);
        setResponse("");
      } else {
        setDone(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setStageIdx(0);
    setResponse("");
    setFeedbacks([]);
    setDone(false);
  }

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
      <div className="space-y-5">
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          {videoFile ? (
            <video
              controls
              src={`/static/video/${videoFile}`}
              className="w-full rounded-md mb-3"
              aria-label="Witness scenario video"
            />
          ) : imageFile ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/static/images/${imageFile}`}
              alt="Scene where the incident occurred"
              className="w-full rounded-md mb-3"
            />
          ) : (
            <div className="aspect-video w-full rounded-md bg-slate-100 grid place-items-center text-slate-400 text-xs mb-3">
              Scene asset placeholder — drop video/image into <code>/public/static/</code>
            </div>
          )}
          {scene ? <p className="text-sm text-slate-700">{scene}</p> : null}
          {openingSpeech ? (
            <blockquote className="mt-3 rounded-md border-l-4 border-[var(--primary)] bg-slate-50 p-3 text-sm italic text-slate-800">
              &ldquo;{openingSpeech}&rdquo;
            </blockquote>
          ) : null}
        </article>

        {!done ? (
          <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="font-semibold">Stage {stageIdx + 1} of {stages.length}</h2>
              {stageIdx > 0 ? (
                <span className="text-xs text-amber-700">↑ Escalated from previous stage</span>
              ) : null}
            </div>
            <p className="text-sm">{stage.prompt}</p>

            <VoiceRecorder onTranscript={(t) => setResponse(t)} />

            <label htmlFor="witness-response" className="block text-sm font-medium mt-2">
              Or type your response
            </label>
            <textarea
              id="witness-response"
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              rows={5}
              className="w-full rounded-md border border-[var(--border)] p-2 text-sm"
              placeholder="What do you say to the witness, and what do you do first?"
            />
            <button
              type="button"
              onClick={submit}
              disabled={submitting || !response.trim()}
              className="rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-sm font-medium disabled:opacity-50"
            >
              {submitting ? "Evaluating…" : "Submit response"}
            </button>
          </article>
        ) : null}

        {feedbacks.map((fb, i) => (
          <ScenarioFeedbackPanel key={i} feedback={fb} />
        ))}

        {done ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-md border border-[var(--border)] bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              Try this scenario again
            </button>
            <Link
              href={`/report?scenario=${scenarioId}`}
              className="rounded-md bg-[var(--accent)] text-white px-3 py-1.5 text-sm font-medium"
            >
              Write the incident report →
            </Link>
          </div>
        ) : null}
      </div>

      <aside className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
        <h3 className="font-semibold mb-2">Incident facts</h3>
        <dl className="space-y-1">
          {Object.entries(facts).map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs uppercase tracking-wide text-slate-500">{k.replace(/_/g, " ")}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}
