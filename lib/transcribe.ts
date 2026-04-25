import {
  TranscribeStreamingClient,
  StartStreamTranscriptionCommand,
} from "@aws-sdk/client-transcribe-streaming";

const REGION = process.env.AWS_REGION ?? "us-west-2";
const SAMPLE_RATE = 16_000;

const streaming = new TranscribeStreamingClient({ region: REGION });

// Streaming transcribe wants raw PCM. The recorder produces a 16-bit PCM WAV
// at 16kHz mono — strip the 44-byte RIFF header so we hand it bare PCM.
function stripWavHeader(audio: ArrayBuffer): Uint8Array {
  const view = new Uint8Array(audio);
  if (view.length >= 12 && view[0] === 0x52 && view[1] === 0x49 && view[2] === 0x46 && view[3] === 0x46) {
    // 'RIFF' header — assume our recorder's standard 44-byte header layout.
    return view.subarray(44);
  }
  return view;
}

function* chunkPcm(pcm: Uint8Array, chunkBytes = 8 * 1024): Generator<Uint8Array> {
  for (let i = 0; i < pcm.length; i += chunkBytes) {
    yield pcm.subarray(i, Math.min(i + chunkBytes, pcm.length));
  }
}

export async function transcribeAudio(args: {
  audio: ArrayBuffer;
  mime: string;
}): Promise<{ transcript: string }> {
  console.log("[transcribe] received", {
    mime: args.mime,
    bytes: args.audio.byteLength,
  });
  if (args.audio.byteLength < 500) {
    console.warn("[transcribe] audio body is tiny — likely empty recording");
    return { transcript: "" };
  }

  const pcm = stripWavHeader(args.audio);
  const chunks = Array.from(chunkPcm(pcm));

  async function* audioStream() {
    for (const chunk of chunks) {
      yield { AudioEvent: { AudioChunk: chunk } };
    }
  }

  const command = new StartStreamTranscriptionCommand({
    LanguageCode: "en-US",
    MediaSampleRateHertz: SAMPLE_RATE,
    MediaEncoding: "pcm",
    AudioStream: audioStream(),
  });

  const response = await streaming.send(command);
  if (!response.TranscriptResultStream) {
    throw new Error("Transcribe stream returned no result stream");
  }

  const fragments: string[] = [];
  for await (const event of response.TranscriptResultStream) {
    const results = event.TranscriptEvent?.Transcript?.Results ?? [];
    for (const r of results) {
      if (r.IsPartial) continue;
      const alt = r.Alternatives?.[0]?.Transcript ?? "";
      if (alt) fragments.push(alt);
    }
  }

  return { transcript: fragments.join(" ").trim() };
}
