import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import {
  TranscribeClient,
  StartTranscriptionJobCommand,
  GetTranscriptionJobCommand,
  type MediaFormat,
} from "@aws-sdk/client-transcribe";

const REGION = process.env.AWS_REGION ?? "us-west-2";
const BUCKET = process.env.AWS_TRANSCRIBE_BUCKET ?? "";
const PREFIX = (process.env.AWS_TRANSCRIBE_PREFIX ?? "").replace(/^\/+|\/+$/g, "");

const s3 = new S3Client({ region: REGION });
const transcribe = new TranscribeClient({ region: REGION });

const MIME_TO_FORMAT: Record<string, MediaFormat> = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "mp4",
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/flac": "flac",
};

function pickFormat(mime: string): MediaFormat {
  const base = mime.split(";")[0].trim().toLowerCase();
  return MIME_TO_FORMAT[base] ?? "webm";
}

function key(suffix: string): string {
  return PREFIX ? `${PREFIX}/${suffix}` : suffix;
}

export async function transcribeAudio(args: {
  audio: ArrayBuffer;
  mime: string;
}): Promise<{ transcript: string }> {
  const jobId = `gr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const format = pickFormat(args.mime);
  const objectKey = key(`uploads/${jobId}.${format}`);
  console.log("[transcribe] received", {
    jobId,
    mime: args.mime,
    format,
    bytes: args.audio.byteLength,
  });
  if (args.audio.byteLength < 500) {
    console.warn("[transcribe] audio body is tiny — likely empty recording");
  }

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: objectKey,
      Body: new Uint8Array(args.audio),
      ContentType: args.mime,
    }),
  );

  const outputKey = key(`transcripts/${jobId}.json`);
  await transcribe.send(
    new StartTranscriptionJobCommand({
      TranscriptionJobName: jobId,
      LanguageCode: "en-US",
      MediaFormat: format,
      Media: { MediaFileUri: `s3://${BUCKET}/${objectKey}` },
      OutputBucketName: BUCKET,
      OutputKey: outputKey,
    }),
  );

  // Poll up to ~90s.
  const start = Date.now();
  while (Date.now() - start < 90_000) {
    const status = await transcribe.send(
      new GetTranscriptionJobCommand({ TranscriptionJobName: jobId }),
    );
    const state = status.TranscriptionJob?.TranscriptionJobStatus;
    if (state === "COMPLETED") break;
    if (state === "FAILED") {
      throw new Error(status.TranscriptionJob?.FailureReason ?? "Transcribe job failed");
    }
    await new Promise((r) => setTimeout(r, 400));
  }

  const obj = await s3.send(new GetObjectCommand({ Bucket: BUCKET, Key: outputKey }));
  const body = await obj.Body?.transformToString();
  if (!body) throw new Error("Empty transcript");
  const parsed = JSON.parse(body) as {
    results?: { transcripts?: { transcript: string }[] };
  };
  const transcript = parsed.results?.transcripts?.[0]?.transcript ?? "";
  return { transcript };
}
