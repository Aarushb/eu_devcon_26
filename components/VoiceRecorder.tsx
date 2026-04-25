"use client";

import { useRef, useState } from "react";

type Props = {
  onTranscript: (text: string) => void;
};

export function VoiceRecorder({ onTranscript }: Props) {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function start() {
    setError(null);
    setTranscript(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType });
        setTranscribing(true);
        try {
          const res = await fetch("/api/transcribe", {
            method: "POST",
            headers: { "content-type": blob.type || "audio/webm" },
            body: await blob.arrayBuffer(),
          });
          if (!res.ok) throw new Error(`Transcribe failed (${res.status})`);
          const data = (await res.json()) as { transcript: string };
          const text = data.transcript ?? "";
          setTranscript(text);
          onTranscript(text);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Transcription failed");
        } finally {
          setTranscribing(false);
        }
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch (err) {
      setError("Microphone permission denied or unavailable.");
      console.error(err);
    }
  }

  function stop() {
    recorderRef.current?.stop();
    setRecording(false);
  }

  return (
    <div className="rounded-md border border-[var(--border)] bg-white p-3 space-y-3">
      <div className="flex items-center gap-3">
        {!recording ? (
          <button
            type="button"
            onClick={start}
            disabled={transcribing}
            className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {transcript ? "Re-record" : "Record response"}
          </button>
        ) : (
          <button
            type="button"
            onClick={stop}
            className="rounded-md bg-slate-700 px-3 py-1.5 text-sm font-semibold text-white"
          >
            Stop recording
          </button>
        )}
        <span aria-live="polite" className="text-xs text-slate-600">
          {recording ? (
            <span className="inline-flex items-center gap-1">
              <span aria-hidden className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
              Recording…
            </span>
          ) : transcribing ? (
            <span className="inline-flex items-center gap-1">
              <span aria-hidden className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              Transcribing… (this can take 10–30s)
            </span>
          ) : transcript ? (
            "Transcript ready"
          ) : (
            "Idle"
          )}
        </span>
      </div>

      {transcript !== null ? (
        <div
          aria-live="polite"
          className="rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm"
        >
          <p className="text-xs uppercase tracking-wide text-emerald-800 font-semibold mb-1">
            We heard
          </p>
          {transcript ? (
            <p className="text-slate-800 whitespace-pre-line">&ldquo;{transcript}&rdquo;</p>
          ) : (
            <p className="italic text-slate-600">
              We did not catch any speech. Try recording again, or type your response below.
            </p>
          )}
          <p className="mt-2 text-xs text-slate-600">
            The transcript has been copied into the text box below — edit it if anything is off, then
            submit.
          </p>
        </div>
      ) : null}

      {error ? <p className="text-xs text-rose-700">{error}</p> : null}
    </div>
  );
}
