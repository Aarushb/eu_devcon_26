"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = {
  scenarioId: string;
  scene?: string;
  openingSpeech?: string;
  facts: Record<string, string>;
};

type Phase =
  | "briefing"
  | "narration"
  | "ready"
  | "clip"
  | "interruption"
  | "question"
  | "review"
  | "complete";

const INTRO_NARRATION = {
  audio: "witness-intro.mp3",
  text:
    "You are a licensed security guard working at a retail store.\n\nWhile monitoring the floor, you observe a customer select merchandise, conceal it under their clothing, and proceed past all points of sale without making any attempt to pay.\n\nYou maintain visual contact throughout and confirm with staff that the item has not been purchased. The individual exits the store.\n\nAt this point, you have reasonable grounds to believe a theft has occurred.",
};

const CLIP = {
  video: "witness-clip-1.mp4",
  // Seconds into the clip where the scenario freezes for the decision.
  // If the video is shorter, we just freeze on `ended`.
  interruptAt: 8,
};

const DECISION = {
  title: "Decision point",
  question: "What is the best next step?",
  options: [
    "Approach safely, identify yourself, state the reason, and follow site policy for detention and police notification.",
    "Use force immediately because the person has left the store.",
    "Search the person's clothing before speaking with them.",
    "Let them leave because security guards can never act on theft.",
  ],
  correct:
    "Approach safely, identify yourself, state the reason, and follow site policy for detention and police notification.",
  explanation:
    "Continuous observation and passing all points of sale support reasonable grounds. The response still needs to be controlled, lawful, and tied to post orders.",
};

export function WitnessScenario({
  scenarioId,
  scene,
  openingSpeech,
  facts,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const narrationRef = useRef<HTMLAudioElement | null>(null);
  const [phase, setPhase] = useState<Phase>("briefing");
  const [selected, setSelected] = useState("");
  const [showResult, setShowResult] = useState(false);

  const correct = selected === DECISION.correct;

  // Auto-play narration when entering narration phase.
  useEffect(() => {
    if (phase !== "narration" || !narrationRef.current) return;
    narrationRef.current.currentTime = 0;
    narrationRef.current.play().catch(() => {
      /* user can press play manually */
    });
  }, [phase]);

  // Start playing the clip when entering clip phase.
  useEffect(() => {
    if (phase !== "clip" || !videoRef.current) return;
    const v = videoRef.current;
    v.currentTime = 0;
    v.play().catch(() => {
      /* user can press play manually */
    });
  }, [phase]);

  // Watch the clip for the interruption point.
  useEffect(() => {
    if (phase !== "clip" || !videoRef.current) return;
    const v = videoRef.current;
    const onTime = () => {
      if (v.currentTime >= CLIP.interruptAt) {
        v.pause();
        setPhase("interruption");
      }
    };
    v.addEventListener("timeupdate", onTime);
    return () => v.removeEventListener("timeupdate", onTime);
  }, [phase]);

  // Brief flash for the "decision point detected" overlay before the MCQ.
  useEffect(() => {
    if (phase !== "interruption") return;
    const t = window.setTimeout(() => setPhase("question"), 1100);
    return () => window.clearTimeout(t);
  }, [phase]);

  function submitAnswer() {
    if (!selected) return;
    setShowResult(true);
    setPhase("review");
  }

  function reset() {
    videoRef.current?.pause();
    narrationRef.current?.pause();
    setPhase("briefing");
    setSelected("");
    setShowResult(false);
  }

  const showVideo =
    phase === "clip" ||
    phase === "interruption" ||
    phase === "question" ||
    phase === "review" ||
    phase === "complete";

  return (
    <div className="space-y-6">
      {/* Cinema strip — only appears once we hit the clip. */}
      {showVideo ? (
        <div className="relative bg-black rounded-sm overflow-hidden shadow-lg">
          <video
            ref={videoRef}
            playsInline
            controls={phase === "clip"}
            src={`/static/video/${CLIP.video}`}
            className="w-full aspect-video"
            aria-label="Witness incident clip"
            onEnded={() => {
              if (phase === "clip") setPhase("interruption");
            }}
          />

          {phase === "interruption" ? (
            <div
              className="absolute inset-0 grid place-items-center bg-black/85 text-white animate-pulse"
              role="status"
              aria-live="assertive"
            >
              <div className="border-2 border-white/80 px-6 py-5 text-center font-mono uppercase tracking-[0.2em]">
                <div className="text-xs text-white/80 mb-2">Scenario paused</div>
                <div className="text-xl font-bold">Decision point</div>
              </div>
            </div>
          ) : null}

          {phase === "question" || phase === "review" ? (
            <div
              className="absolute inset-0 flex items-end bg-gradient-to-t from-black/95 via-black/70 to-black/30"
              aria-live="polite"
            >
              <div className="w-full p-5 sm:p-7 text-white">
                <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/70 mb-2">
                  {DECISION.title}
                </div>
                <h2 className="!text-xl sm:!text-2xl !mt-0 !mb-4 !text-white font-bold">
                  {DECISION.question}
                </h2>

                <fieldset className="grid sm:grid-cols-2 gap-2">
                  <legend className="sr-only">{DECISION.question}</legend>
                  {DECISION.options.map((option) => {
                    const id = `decision-${option.replace(/\W+/g, "-")}`;
                    const isSelected = selected === option;
                    const isCorrectOption = option === DECISION.correct;
                    let stateClass =
                      "border-white/30 bg-black/40 hover:bg-black/60 hover:border-white/60";
                    if (showResult) {
                      if (isCorrectOption) {
                        stateClass =
                          "border-[var(--success)] bg-[var(--success)]/25";
                      } else if (isSelected) {
                        stateClass = "border-[var(--warn)] bg-[var(--warn)]/25";
                      } else {
                        stateClass = "border-white/15 bg-black/30 opacity-70";
                      }
                    } else if (isSelected) {
                      stateClass = "border-white bg-white/15";
                    }
                    return (
                      <label
                        key={option}
                        htmlFor={id}
                        className={`flex gap-3 p-3 border rounded-sm cursor-pointer text-sm leading-snug transition-colors ${stateClass}`}
                      >
                        <input
                          id={id}
                          type="radio"
                          name="decision"
                          value={option}
                          checked={isSelected}
                          disabled={showResult}
                          onChange={(event) => setSelected(event.target.value)}
                          className="mt-1 accent-white"
                        />
                        <span>{option}</span>
                      </label>
                    );
                  })}
                </fieldset>

                {showResult ? (
                  <div
                    className={`mt-4 border-l-[6px] p-3 bg-white text-[var(--foreground)] ${
                      correct ? "border-[var(--success)]" : "border-[var(--warn)]"
                    }`}
                  >
                    <p className="font-bold m-0">
                      {correct ? "Correct" : "Review this point"}
                    </p>
                    <p className="text-sm m-0 mt-1">{DECISION.explanation}</p>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap gap-2">
                  {!showResult ? (
                    <button
                      type="button"
                      onClick={submitAnswer}
                      disabled={!selected}
                      className="btn-primary disabled:opacity-50"
                    >
                      Lock in answer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPhase("complete")}
                      className="btn-primary"
                    >
                      Continue
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {phase === "briefing" ? (
        <article className="panel space-y-4">
          <div className="flex items-baseline justify-between flex-wrap gap-2">
            <h2 className="!text-lg !mt-0 !mb-0">Witness briefing</h2>
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--muted-text)]">
              Step 1 of 3
            </span>
          </div>
          {scene ? <p className="m-0 text-sm">{scene}</p> : null}
          {openingSpeech ? (
            <blockquote className="border-l-[6px] border-[var(--primary)] bg-[var(--surface-muted)] p-4 italic text-[var(--foreground)] text-base leading-relaxed m-0">
              <span aria-hidden className="mr-1 text-[var(--primary)] font-bold">
                &ldquo;
              </span>
              {openingSpeech}
              <span aria-hidden className="ml-1 text-[var(--primary)] font-bold">
                &rdquo;
              </span>
            </blockquote>
          ) : null}
          <FactsBlock facts={facts} />
          <button
            type="button"
            onClick={() => setPhase("narration")}
            className="btn-primary"
          >
            Start narration
          </button>
        </article>
      ) : null}

      {phase === "narration" || phase === "ready" ? (
        <article className="panel space-y-4" aria-live="polite">
          <div className="flex items-baseline justify-between flex-wrap gap-2">
            <h2 className="!text-lg !mt-0 !mb-0">Scenario narration</h2>
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--muted-text)]">
              Step 2 of 3
            </span>
          </div>
          <audio
            ref={narrationRef}
            controls
            preload="auto"
            src={`/static/audio/${INTRO_NARRATION.audio}`}
            className="w-full"
            aria-label="Witness scenario opening narration"
            onEnded={() => setPhase("ready")}
          />
          <p className="text-sm text-[var(--foreground)] whitespace-pre-line m-0">
            {INTRO_NARRATION.text}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                narrationRef.current?.pause();
                setPhase("clip");
              }}
              className="btn-primary"
            >
              {phase === "ready" ? "Begin incident" : "Skip narration & begin"}
            </button>
          </div>
        </article>
      ) : null}

      {phase === "complete" ? (
        <article className="panel space-y-4">
          <h2 className="!text-lg !mt-0 !mb-0">Scenario complete</h2>
          <p className="text-sm m-0">
            Document what happened in an incident report. Your decision and the
            facts you saw belong in the narrative.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={reset} className="btn-default">
              Try this scenario again
            </button>
            <Link href={`/report?scenario=${scenarioId}`} className="btn-primary">
              Write the incident report
            </Link>
          </div>
        </article>
      ) : null}
    </div>
  );
}

function FactsBlock({ facts }: { facts: Record<string, string> }) {
  const entries = Object.entries(facts);
  if (entries.length === 0) return null;
  const HIGHLIGHTED = new Set(["time", "date", "location", "witness", "subject_description"]);
  return (
    <section aria-label="Incident facts" className="well">
      <h3 className="!text-sm !mt-0 !mb-3 font-bold uppercase tracking-wide text-[var(--muted-text)]">
        Incident facts
      </h3>
      <dl className="grid sm:grid-cols-2 gap-x-4 gap-y-3 m-0">
        {entries.map(([k, v]) => {
          const isKey = HIGHLIGHTED.has(k);
          return (
            <div key={k}>
              <dt className="text-xs font-bold uppercase tracking-wide text-[var(--muted-text)] capitalize">
                {k.replace(/_/g, " ")}
              </dt>
              <dd
                className={`m-0 ${
                  isKey
                    ? "text-base font-bold text-[var(--primary)]"
                    : "text-sm text-[var(--foreground)]"
                }`}
              >
                {v}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
