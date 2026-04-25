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

  const anyWrong = Object.entries(answers).some(([id, val]) => {
    const q = questions.find((q) => q.id === id);
    return q && submittedFor[id] && val !== q.correct;
  });

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-5 items-start">
      <div className="space-y-5">
        <RadioPlayer src={audioSrc} label={title} />
        {narrative ? <div className="well text-sm">{narrative}</div> : null}

        <section className="space-y-4" aria-label="Classification questions">
          {questions.map((q, i) => {
            const submitted = !!submittedFor[q.id];
            const picked = answers[q.id];
            const isCorrect = submitted && picked === q.correct;
            return (
              <article key={q.id} className="panel">
                <p className="font-bold text-[var(--foreground)] m-0">Question {i + 1}</p>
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
                    <strong className="alert-title">
                      {isCorrect ? "Correct." : `Not quite — correct answer: "${q.correct}".`}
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

        {anyWrong && transcript ? (
          <aside className="alert alert-info" aria-live="polite">
            <strong className="alert-title">Transcript</strong>
            <p className="whitespace-pre-line m-0 text-sm">{transcript}</p>
          </aside>
        ) : null}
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
