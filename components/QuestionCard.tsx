"use client";

import { useState, useId } from "react";

type Question = {
  id: string;
  type: string;
  body: string;
  options: string[];
  correctAnswer: string;
  explanationEn: string;
  languageNote: string | null;
};

export function QuestionCard({
  question,
  index,
  onAnswered,
}: {
  question: Question;
  index: number;
  onAnswered?: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const groupId = useId();
  const isCorrect = submitted && selected === question.correctAnswer;

  function submit() {
    if (selected === null) return;
    setSubmitted(true);
    onAnswered?.(selected === question.correctAnswer);
  }

  function reset() {
    setSelected(null);
    setSubmitted(false);
  }

  return (
    <article
      className={`rounded-xl border p-5 transition ${
        submitted
          ? isCorrect
            ? "border-emerald-400 bg-emerald-50"
            : "border-rose-400 bg-rose-50"
          : "border-[var(--border)] bg-[var(--surface)]"
      }`}
      aria-live="polite"
    >
      <div className="flex items-baseline gap-2 mb-3">
        <span className="text-xs font-semibold text-slate-500">Q{index + 1}</span>
        <span className="text-xs uppercase tracking-wide text-slate-400">
          {question.type === "tf" ? "True / False" : "Multiple choice"}
        </span>
      </div>
      <p className="font-medium mb-4 text-base leading-snug">{question.body}</p>

      <fieldset disabled={submitted} className="space-y-2">
        <legend className="sr-only">Answer choices</legend>
        {question.options.map((opt) => {
          const id = `${groupId}-${opt}`;
          const isPicked = selected === opt;
          const isAnswer = submitted && opt === question.correctAnswer;
          const isWrongPick = submitted && isPicked && opt !== question.correctAnswer;
          return (
            <label
              key={opt}
              htmlFor={id}
              className={`flex items-start gap-3 rounded-md border p-3 cursor-pointer text-sm ${
                isAnswer
                  ? "border-emerald-500 bg-emerald-100"
                  : isWrongPick
                    ? "border-rose-500 bg-rose-100"
                    : isPicked
                      ? "border-[var(--primary)] bg-slate-50"
                      : "border-[var(--border)] bg-white hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                id={id}
                name={groupId}
                value={opt}
                checked={isPicked}
                onChange={() => setSelected(opt)}
                className="mt-0.5"
              />
              <span>{opt}</span>
            </label>
          );
        })}
      </fieldset>

      {!submitted ? (
        <div className="mt-4">
          <button
            type="button"
            onClick={submit}
            disabled={selected === null}
            className="rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Submit answer
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3" aria-live="polite">
          <p className="text-sm font-semibold">
            {isCorrect ? "Correct." : `Not quite — the correct answer is "${question.correctAnswer}".`}
          </p>
          <p className="text-sm text-slate-700">{question.explanationEn}</p>
          {question.languageNote ? (
            <div
              role="note"
              className="rounded-md border border-sky-300 bg-sky-50 p-3 text-sm text-sky-900"
            >
              <strong className="block text-xs uppercase tracking-wide text-sky-700">
                Language coaching
              </strong>
              {question.languageNote}
            </div>
          ) : null}
          <button
            type="button"
            onClick={reset}
            className="rounded-md border border-[var(--border)] bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            Try again
          </button>
        </div>
      )}
    </article>
  );
}
