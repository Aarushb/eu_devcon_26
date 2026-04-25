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
        <article className="panel">
          {videoFile ? (
            <video
              controls
              src={`/static/video/${videoFile}`}
              className="w-full rounded-sm mb-3"
              aria-label="Witness scenario video"
            />
          ) : imageFile ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/static/images/${imageFile}`}
              alt="Scene where the incident occurred"
              className="w-full rounded-sm mb-3"
            />
          ) : (
            <div className="aspect-video w-full bg-[var(--surface-muted)] grid place-items-center text-sm text-[var(--muted-text)] border border-dashed border-[var(--border)] mb-3">
              Scene asset placeholder — drop video/image into <code>/public/static/</code>
            </div>
          )}
          {scene ? <p className="text-base text-[var(--foreground)] m-0">{scene}</p> : null}
          {openingSpeech ? (
            <blockquote className="mt-3 border-l-[6px] border-[var(--primary)] bg-[var(--surface-muted)] p-3 italic text-[var(--foreground)]">
              &ldquo;{openingSpeech}&rdquo;
            </blockquote>
          ) : null}
        </article>

        {!done ? (
          <article className="panel space-y-3">
            <div className="flex items-baseline justify-between flex-wrap gap-2">
              <h2 className="!text-lg !mt-0 !mb-0">
                Stage {stageIdx + 1} of {stages.length}
              </h2>
              {stageIdx > 0 ? (
                <span className="text-sm font-bold text-[var(--error)]">
                  Escalated from previous stage
                </span>
              ) : null}
            </div>
            <p className="text-base">{stage.prompt}</p>

            <VoiceRecorder onTranscript={(t) => setResponse(t)} />

            <label htmlFor="witness-response" className="form-label mt-2">
              Or type your response
            </label>
            <textarea
              id="witness-response"
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              rows={5}
              className="form-control"
              placeholder="What do you say to the witness, and what do you do first?"
            />
            <button
              type="button"
              onClick={submit}
              disabled={submitting || !response.trim()}
              className="btn-primary disabled:opacity-50"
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
            <button type="button" onClick={reset} className="btn-default">
              Try this scenario again
            </button>
            <Link href={`/report?scenario=${scenarioId}`} className="btn-primary">
              Write the incident report
            </Link>
          </div>
        ) : null}
      </div>

      <aside className="panel">
        <h3 className="!text-base !mt-0 !mb-2">Incident facts</h3>
        <dl className="space-y-2 m-0">
          {Object.entries(facts).map(([k, v]) => (
            <div key={k}>
              <dt className="text-sm font-bold text-[var(--foreground)] capitalize">
                {k.replace(/_/g, " ")}
              </dt>
              <dd className="text-sm text-[var(--foreground)] m-0">{v}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}
