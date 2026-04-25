"use client";

import { useEffect, useRef, useState } from "react";
import { VoiceRecorder } from "@/components/VoiceRecorder";
import type { ScenarioStage } from "@/lib/db/schema";
import type { ScenarioFeedback } from "@/lib/bedrock";

type Props = {
  scene?: string;
  facts: Record<string, string>;
  stages: ScenarioStage[];
  stageAudio?: Record<string, string>;
};

type LogItem =
  | {
      kind: "control";
      stageId: string;
      text: string;
      audio?: string;
      ts: string;
    }
  | {
      kind: "scene";
      stageId: string;
      text: string;
      ts: string;
    }
  | {
      kind: "user";
      stageId: string;
      text: string;
      ts: string;
      feedback?: ScenarioFeedback;
    };

function nowStamp(): string {
  const d = new Date();
  return d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function buildStageItem(stage: ScenarioStage, audioFile?: string): LogItem {
  const isScene = !audioFile && /^scene update/i.test(stage.prompt.trim());
  return {
    kind: isScene ? "scene" : "control",
    stageId: stage.id,
    text: stage.prompt,
    audio: audioFile,
    ts: nowStamp(),
  };
}

export function RadioDispatchScenario({ scene, facts, stages, stageAudio }: Props) {
  const [connected, setConnected] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [log, setLog] = useState<LogItem[]>([]);
  const [response, setResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  // Connect — push first transmission and start the drill.
  function connect() {
    setConnected(true);
    const first = stages[0];
    if (!first) return;
    setLog([buildStageItem(first, stageAudio?.[first.id])]);
  }

  // Auto-scroll to the latest log item whenever it grows.
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [log.length]);

  async function send() {
    if (!response.trim() || submitting) return;
    const stage = stages[stageIdx];
    if (!stage) return;

    const userText = response;
    setResponse("");
    setSubmitting(true);

    const userItem: LogItem = {
      kind: "user",
      stageId: stage.id,
      text: userText,
      ts: nowStamp(),
    };
    setLog((prev) => [...prev, userItem]);

    try {
      const res = await fetch("/api/evaluate/scenario", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          stagePrompt: stage.prompt,
          expectations: stage.expectations,
          studentResponse: userText,
        }),
      });
      const fb = (await res.json()) as ScenarioFeedback;

      // Attach feedback to the user item we just pushed.
      setLog((prev) =>
        prev.map((it, i) => (i === prev.length - 1 ? { ...it, feedback: fb } : it)),
      );

      const isLast = stageIdx >= stages.length - 1;
      if (fb.sufficient && !isLast) {
        const next = stages[stageIdx + 1];
        setStageIdx(stageIdx + 1);
        setLog((prev) => [...prev, buildStageItem(next, stageAudio?.[next.id])]);
      } else if (fb.sufficient && isLast) {
        setDone(true);
      } else if (!fb.sufficient && stage.escalationOnInsufficient) {
        // Push Control's escalation as a control transmission, allow retry on same stage.
        const esc: LogItem = {
          kind: "control",
          stageId: stage.id,
          text: stage.escalationOnInsufficient,
          ts: nowStamp(),
        };
        setLog((prev) => [...prev, esc]);
      } else {
        setDone(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setConnected(false);
    setStageIdx(0);
    setLog([]);
    setResponse("");
    setDone(false);
  }

  const currentStage = stages[stageIdx];
  const status = !connected
    ? "OFFLINE"
    : done
      ? "DRILL COMPLETE"
      : submitting
        ? "TRANSMITTING"
        : "AWAITING UNIT 5";

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
      <div className="space-y-4">
        <ConsoleBanner />
        <RadioStatusBar
          status={status}
          channel={facts.unit ?? "Unit 5"}
          stageNumber={stageIdx + 1}
          stageTotal={stages.length}
          connected={connected}
          done={done}
        />

        {scene && !connected ? (
          <article className="panel">
            <h3 className="!text-base !mt-0 !mb-2 flex items-center gap-2">
              <BriefingIcon />
              Pre-shift briefing
            </h3>
            <p className="text-base text-[var(--foreground)] m-0">{scene}</p>
          </article>
        ) : null}

        <FactsBlock facts={facts} />

        {/* Transmission log */}
        <section
          aria-label="Radio transmission log"
          className="border border-[var(--border)] rounded-sm bg-[var(--surface)] divide-y divide-[var(--border)]"
        >
          <header className="px-4 py-2 bg-[var(--surface-muted)] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[var(--muted-text)]">
            <span className="flex items-center gap-2">
              <BroadcastIcon />
              Channel log
            </span>
            <span aria-live="polite">{log.length} transmission{log.length === 1 ? "" : "s"}</span>
          </header>

          <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto">
            {!connected ? (
              <div className="text-sm text-[var(--muted-text)] py-8 text-center">
                Channel idle. Connect to begin the drill.
              </div>
            ) : null}

            {log.map((item, i) => (
              <TransmissionRow
                key={i}
                item={item}
                index={i + 1}
                autoplay={
                  item.kind === "control" &&
                  i === log.length - 1 &&
                  !!item.audio
                }
              />
            ))}

            <div ref={logEndRef} />
          </div>
        </section>

        {/* Composer / connect / reset */}
        {!connected ? (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={connect} className="btn-primary">
              <PowerIcon />
              <span>Connect to Control</span>
            </button>
            <span className="text-sm text-[var(--muted-text)]">
              Microphone access will be requested when you record your first transmission.
            </span>
          </div>
        ) : !done && currentStage ? (
          <article className="panel space-y-3">
            <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[var(--border)]">
              <h3 className="!text-sm !mt-0 !mb-0 font-bold uppercase tracking-wider flex items-center gap-2">
                <MicIcon />
                Transmit — Unit 5
              </h3>
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted-text)]">
                Stage {stageIdx + 1}/{stages.length}
              </span>
            </div>
            <p className="text-sm text-[var(--muted-text)] m-0">
              Press to record. Speak clearly and end with &ldquo;Over.&rdquo;
            </p>

            <VoiceRecorder onTranscript={(t) => setResponse(t)} />

            <button
              type="button"
              onClick={send}
              disabled={submitting || !response.trim()}
              className="btn-primary disabled:opacity-50"
            >
              {submitting ? "Transmitting…" : "Send transmission"}
            </button>
          </article>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={reset} className="btn-default">
              Run drill again
            </button>
          </div>
        )}
      </div>

      <aside className="panel" aria-label="Radio etiquette tips">
        <h3 className="!text-base !mt-0 !mb-2 flex items-center gap-2">
          <TipIcon />
          Radio etiquette
        </h3>
        <ul className="text-sm space-y-2 list-disc pl-5 m-0">
          <li>Start with who you&apos;re calling, then your unit ID.</li>
          <li>Be brief, factual, and calm.</li>
          <li>Avoid speculation — describe what you observe.</li>
          <li>End every transmission with &ldquo;Over.&rdquo;</li>
        </ul>
      </aside>
    </div>
  );
}

function ConsoleBanner() {
  return (
    <div className="flex items-stretch border border-[var(--primary)] rounded-sm overflow-hidden">
      <div className="bg-[var(--primary)] text-white px-3 py-2 flex items-center font-mono text-[11px] uppercase tracking-[0.18em] font-bold">
        Dispatch Console
      </div>
      <div className="flex-1 px-3 py-2 bg-white flex items-center justify-between text-[11px] uppercase tracking-[0.14em] text-[var(--muted-text)] font-mono">
        <span>Restricted — training simulation</span>
        <span className="hidden sm:inline">ABST · Module 6 — Radio communications</span>
      </div>
    </div>
  );
}

function RadioStatusBar({
  status,
  channel,
  stageNumber,
  stageTotal,
  connected,
  done,
}: {
  status: string;
  channel: string;
  stageNumber: number;
  stageTotal: number;
  connected: boolean;
  done: boolean;
}) {
  const dotColor = !connected
    ? "bg-[var(--border-strong)]"
    : done
      ? "bg-[var(--success)]"
      : "bg-[var(--signature-red)]";
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--primary)] border border-[var(--primary)] rounded-sm overflow-hidden font-mono text-[11px] uppercase tracking-[0.14em]"
    >
      <Field label="Status">
        <span className="flex items-center gap-2">
          <span aria-hidden className={`h-2 w-2 rounded-full ${dotColor}`} />
          {status}
        </span>
      </Field>
      <Field label="Channel">{channel}</Field>
      <Field label="Stage">
        {stageNumber}/{stageTotal}
      </Field>
      <Field label="Time">
        <span className="tabular-nums">{nowStamp()}</span>
      </Field>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-white px-3 py-2">
      <div className="text-[10px] text-[var(--muted-text)] font-bold tracking-[0.18em] mb-0.5">
        {label}
      </div>
      <div className="text-[var(--foreground)] font-bold">{children}</div>
    </div>
  );
}

function TransmissionRow({
  item,
  index,
  autoplay,
}: {
  item: LogItem;
  index: number;
  autoplay: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Auto-play newly arrived Control audio (browsers permit this after the
  // user clicked "Connect to Control" — that interaction unlocks autoplay).
  useEffect(() => {
    if (autoplay && audioRef.current) {
      audioRef.current.play().catch(() => {
        /* autoplay blocked — user can click controls */
      });
    }
  }, [autoplay]);

  const seq = String(index).padStart(2, "0");
  const fb = item.kind === "user" ? item.feedback : null;

  let from: string;
  let to: string;
  let accent: string;
  let kindLabel: string;
  if (item.kind === "control") {
    from = "CONTROL";
    to = "UNIT 5";
    accent = "border-[var(--primary)]";
    kindLabel = "Voice transmission";
  } else if (item.kind === "scene") {
    from = "FIELD";
    to = "UNIT 5";
    accent = "border-[var(--warn)]";
    kindLabel = "Scene observation";
  } else {
    accent = !fb
      ? "border-[var(--border-strong)]"
      : fb.sufficient
        ? "border-[var(--success)]"
        : "border-[var(--warn)]";
    from = "UNIT 5";
    to = "CONTROL";
    kindLabel = "Voice reply";
  }

  return (
    <article
      className={`border ${accent} border-l-[6px] bg-white rounded-sm overflow-hidden`}
    >
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-3 py-1.5 bg-[var(--surface-muted)] border-b border-[var(--border)] font-mono text-[11px] uppercase tracking-[0.14em]">
        <span className="text-[var(--muted-text)]">#{seq}</span>
        <span className="flex items-center gap-2 text-[var(--foreground)] font-bold">
          {item.kind === "control" ? (
            <BroadcastIcon />
          ) : item.kind === "scene" ? (
            <SceneDotIcon />
          ) : (
            <MicIcon />
          )}
          <span>
            <span className="text-[var(--muted-text)]">From</span> {from}{" "}
            <span className="text-[var(--muted-text)]">→ To</span> {to}
          </span>
        </span>
        <span className="tabular-nums text-[var(--muted-text)]">{item.ts}</span>
      </header>
      <div className="p-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--muted-text)] mb-2">
          {kindLabel}
        </p>
        {item.kind === "control" && item.audio ? (
          <audio
            ref={audioRef}
            controls
            src={`/static/audio/${item.audio}`}
            preload="auto"
            className="w-full mb-2"
            aria-label="Control transmission audio"
          />
        ) : null}
        <p className="whitespace-pre-line text-sm leading-relaxed m-0">{item.text}</p>
        {fb ? (
          <div className="mt-3 pt-2 border-t border-[var(--border)] grid sm:grid-cols-[auto_auto_1fr] gap-x-4 gap-y-1 text-xs">
            <span className="font-mono uppercase tracking-[0.14em] font-bold text-[var(--foreground)]">
              {fb.sufficient ? "Acknowledged" : "Needs more"}
            </span>
            <span className="font-mono uppercase tracking-[0.14em] text-[var(--muted-text)] tabular-nums">
              Score {fb.score}/100
            </span>
            {fb.summary ? (
              <span className="text-[var(--foreground)] sm:col-span-1">{fb.summary}</span>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

function FactsBlock({ facts }: { facts: Record<string, string> }) {
  const entries = Object.entries(facts);
  if (entries.length === 0) return null;
  const HIGHLIGHTED = new Set(["unit", "time", "date", "location"]);
  return (
    <section aria-label="Briefing" className="well">
      <h3 className="!text-sm !mt-0 !mb-3 font-bold uppercase tracking-wide text-[var(--muted-text)]">
        Briefing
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

function BroadcastIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="text-current">
      <circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none" />
      <path d="M4 4.5a3.5 3.5 0 0 0 0 5M10 4.5a3.5 3.5 0 0 1 0 5" />
      <path d="M2 2.5a6.5 6.5 0 0 0 0 9M12 2.5a6.5 6.5 0 0 1 0 9" />
    </svg>
  );
}
function MicIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="text-[var(--primary)]">
      <rect x="5" y="1.5" width="4" height="7" rx="2" />
      <path d="M2.5 7a4.5 4.5 0 0 0 9 0" />
      <path d="M7 11.5v1.5" />
    </svg>
  );
}
function PowerIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M8 2v6" />
      <path d="M4.5 4.5a5 5 0 1 0 7 0" />
    </svg>
  );
}
function TipIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--primary)]">
      <path d="M9 1.5a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9z" />
      <path d="M7 15h4M8 17h2" />
    </svg>
  );
}
function BriefingIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--primary)]">
      <rect x="3" y="2.5" width="12" height="13" rx="1" />
      <path d="M5.5 6h7M5.5 9h7M5.5 12h4" />
    </svg>
  );
}
function SceneDotIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M7 1.5L1.5 12h11z" />
      <path d="M7 6v3" />
      <circle cx="7" cy="10.5" r="0.5" fill="currentColor" stroke="none" />
    </svg>
  );
}
