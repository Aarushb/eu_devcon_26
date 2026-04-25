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
    <article className="panel" aria-live="polite">
      <div className="flex items-baseline gap-3 mb-3">
        <span className="font-bold text-[var(--foreground)]">Question {index + 1}</span>
        <span className="text-sm text-[var(--muted-text)]">
          {question.type === "tf" ? "True or false" : "Multiple choice"}
        </span>
      </div>
      <p className="font-bold mb-4 text-base leading-snug">{question.body}</p>

      <fieldset disabled={submitted} className="space-y-2">
        <legend className="sr-only">Answer choices</legend>
        {question.options.map((opt) => {
          const id = `${groupId}-${opt}`;
          const isPicked = selected === opt;
          const isAnswer = submitted && opt === question.correctAnswer;
          const isWrongPick = submitted && isPicked && opt !== question.correctAnswer;
          const baseClass =
            "flex items-start gap-3 border p-3 cursor-pointer text-base bg-white rounded-sm";
          const stateClass = isAnswer
            ? "border-[var(--success)] border-l-[6px]"
            : isWrongPick
              ? "border-[var(--error)] border-l-[6px]"
              : isPicked
                ? "border-[var(--primary)] border-l-[6px]"
                : "border-[var(--border)] hover:bg-[var(--surface-muted)]";
          return (
            <label key={opt} htmlFor={id} className={`${baseClass} ${stateClass}`}>
              <input
                type="radio"
                id={id}
                name={groupId}
                value={opt}
                checked={isPicked}
                onChange={() => setSelected(opt)}
                className="mt-1"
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
            className="btn-primary disabled:opacity-50"
          >
            Submit answer
          </button>
        </div>
      ) : (
        <div
          className={`mt-4 alert ${isCorrect ? "alert-success" : "alert-danger"}`}
          aria-live="polite"
        >
          <strong className="alert-title">
            {isCorrect
              ? "Correct."
              : `Not quite — the correct answer is "${question.correctAnswer}".`}
          </strong>
          <p className="m-0 text-sm text-[var(--foreground)]">{question.explanationEn}</p>
          {question.languageNote ? (
            <div className="mt-3 alert alert-info" role="note">
              <strong className="alert-title">Language coaching</strong>
              <p className="m-0 text-sm">{question.languageNote}</p>
            </div>
          ) : null}
          <button type="button" onClick={reset} className="btn-default mt-3">
            Try again
          </button>
        </div>
      )}
    </article>
  );
}
