"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Props = {
  scenarioId: string;
  scene?: string;
  openingSpeech?: string;
  facts: Record<string, string>;
};

type Choice = {
  body: string;
  options: { id: "A" | "B" | "C" | "D"; label: string }[];
  correct: "A" | "B" | "C" | "D";
  explanation: string;
};

type FillBlank = {
  body: string;
  prefix: string;
  suffix: string;
  accepts: string[];
  explanation: string;
};

type Stage = {
  id: string;
  narration: { audio: string; text: string };
  video: string;
  choice: Choice;
  followUp?: FillBlank;
};

const INTRO_TEXT =
  "You are a licensed security guard working at a retail store.\n\nWhile monitoring the floor, you observe a customer select merchandise, conceal it under their clothing, and proceed past all points of sale without making any attempt to pay.\n\nYou maintain visual contact throughout and confirm with staff that the item has not been purchased. The individual exits the store.\n\nAt this point, you have reasonable grounds to believe a theft has occurred.";

const STAGES: Stage[] = [
  {
    id: "arrest-authority",
    narration: { audio: "witness-intro.mp3", text: INTRO_TEXT },
    video: "witness-clip-1.mp4",
    choice: {
      body: "What is your next step?",
      options: [
        { id: "A", label: "Immediately arrest the individual using reasonable force" },
        { id: "B", label: "Detain the individual under citizen's arrest authority" },
        { id: "C", label: "Follow them and wait for police without intervening" },
        { id: "D", label: "Ignore the situation" },
      ],
      correct: "B",
      explanation:
        "You have reasonable grounds to believe a theft has occurred — that authorizes a citizen's arrest. Any force used must be reasonable and necessary, not immediate or excessive.",
    },
    followUp: {
      body: "This arrest is authorized under Section ___ of the Criminal Code.",
      prefix: "Section",
      suffix: "of the Criminal Code",
      accepts: ["494", "s. 494", "s.494", "section 494"],
      explanation:
        "Section 494 of the Criminal Code grants any person the authority to arrest someone they find committing an indictable offence, or escaping from someone with authority to arrest them.",
    },
  },
  {
    id: "verbal-explanation",
    narration: {
      audio: "witness-stage-2.mp3",
      text:
        "As you approach to arrest the suspect and inform the individual they are being detained, they respond:\n\n“Wait, I just forgot to pay. I was literally turning around to go back inside.”\n\nTheir tone is calm, and they are not resisting.",
    },
    video: "witness-clip-2.mp4",
    choice: {
      body: "How do you respond?",
      options: [
        { id: "A", label: "Release them immediately since they explained" },
        { id: "B", label: "Maintain detention based on reasonable grounds" },
        { id: "C", label: "Escalate force to ensure compliance" },
        { id: "D", label: "Search their belongings to verify their claim" },
      ],
      correct: "B",
      explanation:
        "Your decision must be based on observed actions and reasonable grounds, not just verbal explanations. The suspect's claim does not override the evidence you observed.",
    },
  },
  {
    id: "vehicle-search",
    narration: {
      audio: "witness-stage-3.mp3",
      text:
        "A coworker informs you that the individual may have additional unpaid merchandise in their vehicle outside.\n\nThe suspect is now detained and waiting.",
    },
    video: "witness-clip-3.mp4",
    choice: {
      body: "What do you do regarding the vehicle?",
      options: [
        { id: "A", label: "Search the car immediately" },
        { id: "B", label: "Ask for consent to search" },
        { id: "C", label: "Ignore the information completely" },
        { id: "D", label: "Force access to the vehicle" },
      ],
      correct: "B",
      explanation:
        "You do not have authority to search private property without consent or police involvement. You may request consent, but cannot enforce a search.",
    },
  },
  {
    id: "communication-request",
    narration: {
      audio: "witness-stage-4.mp3",
      text:
        "While waiting, the suspect says:\n\n“Can I please call my children? They’re waiting for me.”",
    },
    video: "witness-clip-4.mp4",
    choice: {
      body: "What is the most appropriate response?",
      options: [
        { id: "A", label: "Allow reasonable communication if safe" },
        { id: "B", label: "Deny all communication" },
        { id: "C", label: "Ignore the request" },
        { id: "D", label: "Use the request as leverage" },
      ],
      correct: "A",
      explanation:
        "While not legally required, allowing reasonable communication (when safe) reflects professionalism and ethical conduct. Your role includes maintaining dignity and de-escalation.",
    },
  },
];

type Phase =
  | "briefing"
  | "narration"
  | "clip"
  | "question"
  | "review"
  | "fillblank"
  | "fillblank-review"
  | "complete";

export function WitnessScenario({
  scenarioId,
  scene,
  openingSpeech,
  facts,
}: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const narrationRef = useRef<HTMLAudioElement | null>(null);

  const [stageIdx, setStageIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("briefing");
  const [selected, setSelected] = useState<string>("");
  const [blankInput, setBlankInput] = useState("");
  const [blankRight, setBlankRight] = useState<boolean | null>(null);

  const stage = STAGES[stageIdx];
  const isLastStage = stageIdx >= STAGES.length - 1;
  const correctChoice = stage && selected === stage.choice.correct;

  // Auto-play narration on entry.
  useEffect(() => {
    if (phase !== "narration" || !narrationRef.current) return;
    const el = narrationRef.current;
    el.currentTime = 0;
    const p = el.play();
    if (p) p.catch(() => {});
  }, [phase, stageIdx]);

  // Auto-play video on entry.
  useEffect(() => {
    if (phase !== "clip" || !videoRef.current) return;
    const el = videoRef.current;
    el.currentTime = 0;
    const p = el.play();
    if (p) p.catch(() => {});
  }, [phase, stageIdx]);

  function startScenario() {
    setStageIdx(0);
    setSelected("");
    setBlankInput("");
    setBlankRight(null);
    setPhase("narration");
  }

  function skipNarration() {
    narrationRef.current?.pause();
    setPhase("clip");
  }

  function submitChoice() {
    if (!selected) return;
    setPhase("review");
  }

  function continueAfterChoice() {
    if (stage?.followUp && correctChoice) {
      setPhase("fillblank");
      return;
    }
    advance();
  }

  function submitBlank() {
    if (!stage?.followUp) return;
    const cleaned = blankInput.trim().toLowerCase();
    if (!cleaned) return;
    const ok = stage.followUp.accepts.some((a) => a.trim().toLowerCase() === cleaned);
    setBlankRight(ok);
    setPhase("fillblank-review");
  }

  function advance() {
    if (isLastStage) {
      setPhase("complete");
      return;
    }
    setStageIdx((i) => i + 1);
    setSelected("");
    setBlankInput("");
    setBlankRight(null);
    setPhase("narration");
  }

  function reset() {
    videoRef.current?.pause();
    narrationRef.current?.pause();
    setStageIdx(0);
    setSelected("");
    setBlankInput("");
    setBlankRight(null);
    setPhase("briefing");
  }

  const showVideo =
    phase === "narration" ||
    phase === "clip" ||
    phase === "question" ||
    phase === "review" ||
    phase === "fillblank" ||
    phase === "fillblank-review";

  return (
    <div className="space-y-6">
      <ProgressTrack stageIdx={stageIdx} total={STAGES.length} phase={phase} />

      {phase === "briefing" ? (
        <article className="panel space-y-4">
          <div className="flex items-baseline justify-between flex-wrap gap-2">
            <h2 className="!text-lg !mt-0 !mb-0">Witness briefing</h2>
            <span className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--muted-text)]">
              Pre-scenario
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
          <ObjectivesBlock />
          <FactsBlock facts={facts} />
          <button type="button" onClick={startScenario} className="btn-primary">
            Begin scenario
          </button>
        </article>
      ) : null}

      {showVideo && stage ? (
        <div className="relative bg-black border border-[var(--border)] rounded-sm overflow-hidden">
          <video
            key={stage.video}
            ref={videoRef}
            playsInline
            preload="auto"
            controls={phase === "clip"}
            src={`/static/video/${stage.video}`}
            className="block w-full aspect-video"
            aria-label={`Witness scenario clip ${stageIdx + 1}`}
            onEnded={() => {
              if (phase === "clip") setPhase("question");
            }}
          />

          {phase === "narration" ? (
            <div
              className="absolute inset-0 flex items-end bg-gradient-to-t from-black/95 via-black/75 to-black/0 text-white"
              aria-live="polite"
            >
              <div className="w-full p-5 sm:p-6 space-y-4">
                <p className="text-sm sm:text-base text-white whitespace-pre-line m-0 leading-relaxed">
                  {stage.narration.text}
                </p>
                <audio
                  ref={narrationRef}
                  preload="auto"
                  src={`/static/audio/${stage.narration.audio}`}
                  aria-label={`Stage ${stageIdx + 1} narration`}
                  onEnded={() => setPhase("clip")}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={skipNarration}
                    className="btn-primary !bg-white !text-[var(--primary)] !border-white"
                  >
                    Skip narration
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {(phase === "fillblank" || phase === "fillblank-review") && stage.followUp ? (
            <div
              className="absolute inset-0 flex items-end bg-gradient-to-t from-black/95 via-black/75 to-black/0 text-white"
              aria-live="polite"
            >
              <div className="w-full p-5 sm:p-6 space-y-4">
                <h2 className="!text-lg sm:!text-xl !mt-0 !mb-0 !text-white font-bold">
                  Fill in the blank
                </h2>
                <p className="m-0 text-base flex items-center flex-wrap gap-x-2 gap-y-2">
                  <span>{stage.followUp.prefix}</span>
                  <input
                    type="text"
                    value={blankInput}
                    onChange={(e) => setBlankInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && phase === "fillblank") submitBlank();
                    }}
                    disabled={phase === "fillblank-review"}
                    className="form-control inline-block w-32 !py-1 !text-[var(--foreground)]"
                    placeholder="answer"
                    aria-label="Answer"
                    autoFocus
                  />
                  <span>{stage.followUp.suffix}.</span>
                </p>

                {phase === "fillblank-review" ? (
                  <div
                    className={`bg-white text-[var(--foreground)] border-l-[6px] p-3 ${
                      blankRight ? "border-[var(--success)]" : "border-[var(--warn)]"
                    }`}
                  >
                    <p className="font-bold m-0">
                      {blankRight ? "Correct" : "Not quite"}
                    </p>
                    <p className="text-sm m-0 mt-1">
                      {blankRight
                        ? stage.followUp.explanation
                        : `The answer is ${stage.followUp.accepts[0]}. ${stage.followUp.explanation}`}
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {phase === "fillblank" ? (
                    <button
                      type="button"
                      onClick={submitBlank}
                      disabled={!blankInput.trim()}
                      className="btn-primary !bg-white !text-[var(--primary)] !border-white disabled:opacity-50"
                    >
                      Submit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={advance}
                      className="btn-primary !bg-white !text-[var(--primary)] !border-white"
                    >
                      {isLastStage ? "See summary" : "Next stage"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {(phase === "question" || phase === "review") ? (
            <div
              className="absolute inset-0 flex items-end bg-gradient-to-t from-black/95 via-black/75 to-black/0 text-white"
              aria-live="polite"
            >
              <div className="w-full p-5 sm:p-6 space-y-4">
                <h2 className="!text-lg sm:!text-xl !mt-0 !mb-0 !text-white font-bold">
                  {stage.choice.body}
                </h2>

                <fieldset className="grid sm:grid-cols-2 gap-2">
                  <legend className="sr-only">{stage.choice.body}</legend>
                  {stage.choice.options.map((option) => {
                    const id = `stage-${stageIdx}-${option.id}`;
                    const isSelected = selected === option.id;
                    const isCorrectOption = option.id === stage.choice.correct;
                    const reviewing = phase === "review";
                    let stateClass =
                      "border-white/40 bg-white/5 hover:bg-white/15";
                    if (reviewing) {
                      if (isCorrectOption) {
                        stateClass = "border-[var(--success)] bg-[var(--success)]/30";
                      } else if (isSelected) {
                        stateClass = "border-[var(--warn)] bg-[var(--warn)]/30 text-[var(--foreground)]";
                      } else {
                        stateClass = "border-white/20 bg-transparent opacity-60";
                      }
                    } else if (isSelected) {
                      stateClass = "border-white bg-white/20";
                    }
                    return (
                      <label
                        key={option.id}
                        htmlFor={id}
                        className={`flex gap-3 p-3 border-2 rounded-sm cursor-pointer text-sm leading-snug ${stateClass}`}
                      >
                        <input
                          id={id}
                          type="radio"
                          name={`stage-${stageIdx}`}
                          value={option.id}
                          checked={isSelected}
                          disabled={reviewing}
                          onChange={(event) => setSelected(event.target.value)}
                          className="mt-[3px] accent-white"
                        />
                        <span>
                          <span className="font-mono font-bold mr-2">{option.id}.</span>
                          {option.label}
                        </span>
                      </label>
                    );
                  })}
                </fieldset>

                {phase === "review" ? (
                  <div
                    className={`bg-white text-[var(--foreground)] border-l-[6px] p-3 ${
                      correctChoice ? "border-[var(--success)]" : "border-[var(--warn)]"
                    }`}
                  >
                    <p className="font-bold m-0">
                      {correctChoice ? "Correct" : "Review this point"}
                    </p>
                    <p className="text-sm m-0 mt-1">{stage.choice.explanation}</p>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  {phase === "question" ? (
                    <button
                      type="button"
                      onClick={submitChoice}
                      disabled={!selected}
                      className="btn-primary !bg-white !text-[var(--primary)] !border-white disabled:opacity-50"
                    >
                      Lock in answer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={continueAfterChoice}
                      className="btn-primary !bg-white !text-[var(--primary)] !border-white"
                    >
                      {stage.followUp && correctChoice
                        ? "Continue"
                        : isLastStage
                          ? "See summary"
                          : "Next stage"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {phase === "complete" ? (
        <article className="panel space-y-5">
          <header className="flex items-baseline justify-between flex-wrap gap-2 pb-3 border-b border-[var(--border)]">
            <h2 className="!text-2xl !mt-0 !mb-0">Scenario complete</h2>
            <span className="text-sm text-[var(--muted-text)] tabular-nums">
              {STAGES.length} of {STAGES.length} stages
            </span>
          </header>

          <p className="text-sm m-0 text-[var(--muted-text)]">
            In this scenario, you demonstrated the following competencies:
          </p>

          <ul className="m-0 p-0 list-none grid sm:grid-cols-2 gap-3">
            {[
              "Acted on reasonable grounds",
              "Applied lawful citizen's arrest under Section 494",
              "Avoided unauthorized search of private property",
              "Maintained professional conduct and de-escalation",
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 p-3 bg-[var(--surface-muted)] border-l-[6px] border-[var(--success)]"
              >
                <CheckMark />
                <span className="text-sm leading-snug">{item}</span>
              </li>
            ))}
          </ul>

          <div className="well text-sm">
            <p className="m-0">
              The next step is to document this incident in a formal report.
              Your written narrative will be graded against the same rubric used
              in the field.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Link href={`/report?scenario=${scenarioId}`} className="btn-primary">
              Write the incident report
            </Link>
            <button type="button" onClick={reset} className="btn-default">
              Try this scenario again
            </button>
          </div>
        </article>
      ) : null}
    </div>
  );
}

function CheckMark() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      className="mt-0.5 shrink-0 text-[var(--success)]"
    >
      <path
        d="M4 10.5l4 4 8-9"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

function ObjectivesBlock() {
  return (
    <section aria-label="Learning objectives" className="well">
      <h3 className="!text-sm !mt-0 !mb-3 font-bold uppercase tracking-wide text-[var(--muted-text)]">
        Learning objectives
      </h3>
      <ul className="text-sm space-y-1 m-0 pl-5">
        <li>Understand arrest authority (citizen&apos;s arrest)</li>
        <li>Apply reasonable grounds</li>
        <li>Practice communication and de-escalation</li>
        <li>Respect rights and professional conduct</li>
      </ul>
    </section>
  );
}

function ProgressTrack({
  stageIdx,
  total,
  phase,
}: {
  stageIdx: number;
  total: number;
  phase: Phase;
}) {
  if (phase === "briefing") return null;
  return (
    <ol
      aria-label="Scenario progress"
      className="flex flex-wrap gap-1.5 list-none p-0 m-0"
    >
      {Array.from({ length: total }).map((_, i) => {
        const done = i < stageIdx || (i === stageIdx && phase === "complete");
        const active = i === stageIdx && phase !== "complete";
        return (
          <li
            key={i}
            aria-label={`Stage ${i + 1} ${done ? "complete" : active ? "current" : "upcoming"}`}
            className={`flex-1 min-w-[60px] h-1 rounded-sm ${
              done
                ? "bg-[var(--success)]"
                : active
                  ? "bg-[var(--primary)]"
                  : "bg-[var(--border)]"
            }`}
          />
        );
      })}
    </ol>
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
