"use client";

import { useEffect, useRef, useState } from "react";

export function RadioPlayer({
  src,
  label,
  transcript,
}: {
  src?: string | null;
  label: string;
  transcript?: string | null;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    a.addEventListener("play", onPlay);
    a.addEventListener("pause", onPause);
    a.addEventListener("ended", onPause);
    return () => {
      a.removeEventListener("play", onPlay);
      a.removeEventListener("pause", onPause);
      a.removeEventListener("ended", onPause);
    };
  }, []);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) void a.play();
    else a.pause();
  }
  function replay() {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = 0;
    void a.play();
  }

  return (
    <section className="panel" aria-label="Dispatch audio">
      <div className="flex items-center gap-2 mb-1">
        <RadioIcon />
        <h3 className="!text-base !mt-0 !mb-0">Recorded dispatch call</h3>
      </div>
      <p className="text-sm text-[var(--muted-text)] m-0">{label}</p>

      {src ? (
        <audio ref={audioRef} src={src} preload="auto" aria-label={label} />
      ) : (
        <div className="alert alert-info mt-3">
          <strong className="alert-title">No audio asset configured.</strong>
          <p className="m-0 text-sm">
            Place an MP3 in <code>/public/static/audio/</code> and update the scenario record&apos;s{" "}
            <code>audio_file</code>.
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={toggle}
          disabled={!src}
          className="btn-primary disabled:opacity-50"
          aria-label={playing ? "Pause dispatch call" : "Play dispatch call"}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
          <span>{playing ? "Pause" : "Play"}</span>
        </button>
        <button
          type="button"
          onClick={replay}
          disabled={!src}
          className="btn-default disabled:opacity-50"
          aria-label="Replay dispatch call"
        >
          <ReplayIcon />
          <span>Replay</span>
        </button>
      </div>

      {transcript ? (
        <div className="mt-5 well">
          <div className="flex items-center gap-2 mb-2">
            <TranscriptIcon />
            <h4 className="!text-sm !m-0 font-bold uppercase tracking-wide text-[var(--muted-text)]">
              Transcript — what you just heard
            </h4>
          </div>
          <p className="whitespace-pre-line m-0 text-sm leading-relaxed">{transcript}</p>
        </div>
      ) : null}
    </section>
  );
}

function PlayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor">
      <path d="M4 2.5v11l10-5.5z" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="currentColor">
      <rect x="3" y="2.5" width="3.5" height="11" />
      <rect x="9.5" y="2.5" width="3.5" height="11" />
    </svg>
  );
}
function ReplayIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 8a5.5 5.5 0 1 0 1.7-3.97" />
      <path d="M2.5 2.5v3.5h3.5" />
    </svg>
  );
}
function RadioIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="text-[var(--signature-red)]">
      <path d="M10 4v6" />
      <circle cx="10" cy="12" r="2" fill="currentColor" stroke="none" />
      <path d="M5 6.5a7 7 0 0 1 10 0" />
      <path d="M7 8.5a4 4 0 0 1 6 0" />
    </svg>
  );
}
function TranscriptIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--primary)]">
      <rect x="3" y="2.5" width="12" height="13" rx="1" />
      <path d="M5.5 6h7M5.5 9h7M5.5 12h4" />
    </svg>
  );
}
