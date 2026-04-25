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
        {narrative ? (
          <p className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-slate-700">
            {narrative}
          </p>
        ) : null}

        <section className="space-y-4" aria-label="Classification questions">
          {questions.map((q, i) => {
            const submitted = !!submittedFor[q.id];
            const picked = answers[q.id];
            const isCorrect = submitted && picked === q.correct;
            return (
              <article
                key={q.id}
                className={`rounded-xl border p-4 ${
                  submitted
                    ? isCorrect
                      ? "border-emerald-400 bg-emerald-50"
                      : "border-rose-400 bg-rose-50"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <p className="text-xs uppercase tracking-wide text-slate-500">Q{i + 1}</p>
                <p className="font-medium mt-1">{q.body}</p>
                <fieldset disabled={submitted} className="mt-3 space-y-2">
                  <legend className="sr-only">Options</legend>
                  {q.options.map((opt) => {
                    const id = `${q.id}-${opt}`;
                    const checked = picked === opt;
                    return (
                      <label
                        key={opt}
                        htmlFor={id}
                        className={`flex items-start gap-2 rounded-md border p-2 text-sm cursor-pointer ${
                          checked ? "border-[var(--primary)] bg-slate-50" : "border-[var(--border)] bg-white"
                        }`}
                      >
                        <input
                          type="radio"
                          id={id}
                          name={q.id}
                          checked={checked}
                          onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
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
                    className="mt-3 rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] px-3 py-1.5 text-sm disabled:opacity-50"
                  >
                    Submit
                  </button>
                ) : (
                  <div className="mt-3 text-sm space-y-2" aria-live="polite">
                    <p className="font-semibold">
                      {isCorrect ? "Correct." : `Not quite — correct answer: "${q.correct}".`}
                    </p>
                    <p className="text-slate-700">{q.explanation}</p>
                    {!isCorrect ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAnswers((a) => ({ ...a, [q.id]: "" }));
                          setSubmittedFor((s) => ({ ...s, [q.id]: false }));
                        }}
                        className="rounded-md border border-[var(--border)] bg-white px-3 py-1 text-xs hover:bg-slate-50"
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
          <aside
            aria-live="polite"
            className="rounded-md border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900"
          >
            <strong className="block text-xs uppercase tracking-wide text-sky-700 mb-1">
              Transcript
            </strong>
            <p className="whitespace-pre-line">{transcript}</p>
          </aside>
        ) : null}
      </div>

      <aside
        className="rounded-xl border border-dashed border-[var(--border)] bg-white p-4 text-center text-xs text-slate-500"
        aria-label="Scene image placeholder"
      >
        <div className="aspect-square w-full rounded-md bg-slate-100 grid place-items-center text-slate-400">
          Optional scene image
        </div>
        <p className="mt-2">
          Drop a JPG into <code>/public/static/images/</code> and update the scenario&apos;s{" "}
          <code>image_file</code>.
        </p>
      </aside>
    </div>
  );
}
