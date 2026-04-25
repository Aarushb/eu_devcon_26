"use client";

import { useRef, useState } from "react";

type Props = {
  onTranscript: (text: string) => void;
};

const SAMPLE_RATE = 16000;

// Builds a standard 16-bit PCM WAV blob from the recorded Int16 samples.
function buildWavBlob(samples: Int16Array, sampleRate: number): Blob {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  function writeString(offset: number, s: string) {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, "data");
  view.setUint32(40, dataBytes, true);

  // Copy PCM samples after the header.
  const pcmBytes = new Uint8Array(buffer, 44);
  pcmBytes.set(new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength));

  return new Blob([buffer], { type: "audio/wav" });
}

export function VoiceRecorder({ onTranscript }: Props) {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const workletRef = useRef<AudioWorkletNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const samplesRef = useRef<Int16Array[]>([]);

  async function start() {
    setError(null);
    setTranscript(null);
    samplesRef.current = [];

    if (typeof window !== "undefined" && !window.isSecureContext) {
      setError(
        "Microphone requires HTTPS. Open this site over https:// (or localhost) and try again."
      );
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "This browser does not expose navigator.mediaDevices. Use a recent Chrome/Safari/Firefox over HTTPS."
      );
      return;
    }

    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      const name = (err as DOMException)?.name ?? "";
      const msg = (err as Error)?.message ?? "";
      console.warn("[VoiceRecorder] getUserMedia failed", name, msg, err);
      if (name === "NotAllowedError" || name === "SecurityError") {
        setError(
          "Microphone permission was blocked. Click the lock icon in the address bar, allow microphone access, then reload."
        );
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setError("No microphone was found on this device.");
      } else if (name === "NotReadableError") {
        setError("Microphone is in use by another app. Close it and try again.");
      } else {
        setError(`Microphone unavailable (${name || "unknown"}): ${msg}`);
      }
      return;
    }
    streamRef.current = media;

    let ctx: AudioContext;
    try {
      ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
      ctxRef.current = ctx;
      await ctx.audioWorklet.addModule("/pcm-worklet.js");
    } catch (err) {
      console.warn("[VoiceRecorder] audio init failed", err);
      setError(err instanceof Error ? err.message : "Audio worklet failed to load");
      cleanupMedia();
      return;
    }

    const source = ctx.createMediaStreamSource(media);
    const node = new AudioWorkletNode(ctx, "pcm-processor");
    sourceRef.current = source;
    workletRef.current = node;

    node.port.onmessage = (e) => {
      // Buffer Int16 samples for upload on stop.
      samplesRef.current.push(new Int16Array(e.data as ArrayBuffer));
    };

    source.connect(node);
    // Intentionally do not connect to ctx.destination — silence playback.
    setRecording(true);
  }

  async function stop() {
    setRecording(false);
    cleanupMedia();

    // Concatenate all captured Int16 chunks into one buffer.
    const total = samplesRef.current.reduce((n, c) => n + c.length, 0);
    const merged = new Int16Array(total);
    let offset = 0;
    for (const chunk of samplesRef.current) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    samplesRef.current = [];

    if (merged.length === 0) {
      setError("No audio captured. Try again.");
      return;
    }

    const wav = buildWavBlob(merged, SAMPLE_RATE);
    setTranscribing(true);
    try {
      const res = await fetch("/api/transcribe", {
        method: "POST",
        headers: { "content-type": "audio/wav" },
        body: await wav.arrayBuffer(),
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
  }

  function cleanupMedia() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    workletRef.current?.disconnect();
    sourceRef.current?.disconnect();
    ctxRef.current?.close().catch(() => {});
    streamRef.current = null;
    workletRef.current = null;
    sourceRef.current = null;
    ctxRef.current = null;
  }

  return (
    <div className="well space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button
            type="button"
            onClick={start}
            disabled={transcribing}
            className="btn-primary disabled:opacity-50"
          >
            {transcript ? "Re-record" : "Record response"}
          </button>
        ) : (
          <button type="button" onClick={stop} className="btn-default">
            Stop recording
          </button>
        )}
        <span aria-live="polite" className="text-sm text-[var(--muted-text)]">
          {recording ? (
            <span className="inline-flex items-center gap-1">
              <span aria-hidden className="h-2 w-2 rounded-full bg-[var(--signature-red)]" />
              Recording…
            </span>
          ) : transcribing ? (
            <span className="inline-flex items-center gap-1">
              <span aria-hidden className="h-2 w-2 rounded-full bg-[var(--info)]" />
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
        <div className="alert alert-success" aria-live="polite">
          <strong className="alert-title">We heard</strong>
          {transcript ? (
            <p className="m-0 text-sm whitespace-pre-line">&ldquo;{transcript}&rdquo;</p>
          ) : (
            <p className="m-0 text-sm italic text-[var(--muted-text)]">
              We did not catch any speech. Try recording again.
            </p>
          )}
        </div>
      ) : null}

      {error ? (
        <div className="alert alert-danger">
          <p className="m-0 text-sm">{error}</p>
        </div>
      ) : null}
    </div>
  );
}
