"use client";

import { useState } from "react";
import { QuestionCard } from "@/components/QuestionCard";

type Q = {
  id: string;
  type: string;
  body: string;
  options: string[];
  correctAnswer: string;
  explanationEn: string;
  languageNote: string | null;
};

export function ModuleQuestionList({
  moduleNumber,
  questions,
}: {
  moduleNumber: number;
  questions: Q[];
}) {
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);

  function record(isCorrect: boolean, qId: string) {
    setAnswered((a) => a + 1);
    if (isCorrect) setCorrect((c) => c + 1);
    const completed = answered + 1 >= questions.length;
    void fetch("/api/progress", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        moduleNumber,
        answered: answered + 1,
        correct: correct + (isCorrect ? 1 : 0),
        completed,
        // qId included for future analytics; harmless if ignored
        qId,
      }),
    });
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-600" aria-live="polite">
        Answered: {answered}/{questions.length} · Correct: {correct}
      </p>
      <ol className="space-y-3 list-none p-0">
        {questions.map((q, i) => (
          <li key={q.id}>
            <QuestionCard
              question={q}
              index={i}
              onAnswered={(isCorrect) => record(isCorrect, q.id)}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
