"use client";

import { useState } from "react";
import { RadioPlayer } from "@/components/RadioPlayer";

type Q = { id: string; body: string; options: string[]; correct: string; explanation: string };

export function RadioScenario({
  title,
  audioFile,
  transcript,
  narrative,
  questions,
}: {
  title: string;
  audioFile: string | null;
  transcript: string | null;
  narrative?: string;
  questions: Q[];
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedFor, setSubmittedFor] = useState<Record<string, boolean>>({});
  const audioSrc = audioFile ? `/static/audio/${audioFile}` : null;

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-5 items-start">
      <div className="space-y-5">
        <RadioPlayer src={audioSrc} label={title} transcript={transcript} />
        {narrative ? (
          <div className="well text-sm flex items-start gap-2">
            <SceneIcon />
            <span>{narrative}</span>
          </div>
        ) : null}

        <section className="space-y-4" aria-label="Classification questions">
          {questions.map((q, i) => {
            const submitted = !!submittedFor[q.id];
            const picked = answers[q.id];
            const isCorrect = submitted && picked === q.correct;
            return (
              <article key={q.id} className="panel">
                <div className="flex items-center gap-2">
                  <QuestionMarkIcon />
                  <p className="font-bold text-[var(--foreground)] m-0">Question {i + 1}</p>
                </div>
                <p className="font-bold mt-2 mb-3">{q.body}</p>
                <fieldset disabled={submitted} className="space-y-2">
                  <legend className="sr-only">Options</legend>
                  {q.options.map((opt) => {
                    const id = `${q.id}-${opt}`;
                    const checked = picked === opt;
                    const isAnswer = submitted && opt === q.correct;
                    const isWrongPick = submitted && checked && opt !== q.correct;
                    const stateClass = isAnswer
                      ? "border-[var(--success)] border-l-[6px]"
                      : isWrongPick
                        ? "border-[var(--error)] border-l-[6px]"
                        : checked
                          ? "border-[var(--primary)] border-l-[6px]"
                          : "border-[var(--border)] hover:bg-[var(--surface-muted)]";
                    return (
                      <label
                        key={opt}
                        htmlFor={id}
                        className={`flex items-start gap-3 border bg-white p-3 text-base cursor-pointer rounded-sm ${stateClass}`}
                      >
                        <input
                          type="radio"
                          id={id}
                          name={q.id}
                          checked={checked}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                          className="mt-1"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </fieldset>
                {!submitted ? (
                  <button
                    type="button"
                    onClick={() => setSubmittedFor((s) => ({ ...s, [q.id]: true }))}
                    disabled={!picked}
                    className="btn-primary mt-3 disabled:opacity-50"
                  >
                    Submit
                  </button>
                ) : (
                  <div
                    className={`mt-4 alert ${isCorrect ? "alert-success" : "alert-danger"}`}
                    aria-live="polite"
                  >
                    <strong className="alert-title flex items-center gap-2">
                      {isCorrect ? <CheckIcon /> : <CrossIcon />}
                      <span>
                        {isCorrect ? "Correct." : `Not quite — correct answer: "${q.correct}".`}
                      </span>
                    </strong>
                    <p className="m-0 text-sm">{q.explanation}</p>
                    {!isCorrect ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAnswers((a) => ({ ...a, [q.id]: "" }));
                          setSubmittedFor((s) => ({ ...s, [q.id]: false }));
                        }}
                        className="btn-default mt-3"
                      >
                        Try again
                      </button>
                    ) : null}
                  </div>
                )}
              </article>
            );
          })}
        </section>

      </div>

      <aside className="panel text-center" aria-label="Scene image placeholder">
        <div className="aspect-square w-full bg-[var(--surface-muted)] grid place-items-center text-sm text-[var(--muted-text)] border border-dashed border-[var(--border)]">
          Optional scene image
        </div>
        <p className="mt-2 text-sm text-[var(--muted-text)] m-0">
          Drop a JPG into <code>/public/static/images/</code> and update the scenario&apos;s{" "}
          <code>image_file</code>.
        </p>
      </aside>
    </div>
  );
}

function QuestionMarkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="text-[var(--primary)]">
      <circle cx="9" cy="9" r="7" />
      <path d="M7 7a2 2 0 1 1 2.5 1.9c-.5.2-.5.7-.5 1.1" />
      <circle cx="9" cy="13" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--success)]">
      <path d="M3.5 9.5l3.5 3.5 7.5-8" />
    </svg>
  );
}
function CrossIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="text-[var(--error)]">
      <path d="M4 4l10 10M14 4L4 14" />
    </svg>
  );
}
function SceneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--primary)] shrink-0 mt-0.5">
      <circle cx="9" cy="9" r="7" />
      <path d="M9 5v4l2.5 2.5" />
    </svg>
  );
}
