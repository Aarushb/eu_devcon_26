"use client";

import { useEffect, useRef, useState } from "react";

export function RadioPlayer({ src, label }: { src?: string | null; label: string }) {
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
        <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-[var(--signature-red)]" />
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
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={replay}
          disabled={!src}
          className="btn-default disabled:opacity-50"
        >
          Replay
        </button>
      </div>
    </section>
  );
}
