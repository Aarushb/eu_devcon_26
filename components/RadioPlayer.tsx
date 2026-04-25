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
    <div className="rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 p-5 shadow-inner">
      <div className="flex items-center gap-3">
        <span aria-hidden className="h-3 w-3 rounded-full bg-rose-500 animate-pulse" />
        <h3 className="font-mono text-sm uppercase tracking-widest">DISPATCH</h3>
      </div>
      <p className="mt-2 text-xs text-slate-400">{label}</p>

      {src ? (
        <audio ref={audioRef} src={src} preload="auto" aria-label={label} />
      ) : (
        <p className="mt-4 rounded-md border border-dashed border-slate-600 p-3 text-xs text-slate-300">
          No audio asset configured. Place an MP3 in <code>/public/static/audio/</code> and update the
          scenario record&apos;s <code>audio_file</code>.
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={toggle}
          disabled={!src}
          className="rounded-md bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-slate-900 disabled:opacity-50"
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={replay}
          disabled={!src}
          className="rounded-md border border-slate-500 px-3 py-1.5 text-sm disabled:opacity-50"
        >
          Replay
        </button>
      </div>
    </div>
  );
}
