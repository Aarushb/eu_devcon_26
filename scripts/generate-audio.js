// Generates Polly TTS audio for hardcoded scenarios and writes
// the MP3s into public/static/audio/. Run after .env.local has AWS creds:
//
//   npm run audio:generate
//
// The output filenames are referenced by the scenario UI and seeds and are
// committed alongside the code as hardcoded scenario assets.

import { config as loadEnv } from "dotenv";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";

const __dirname = dirname(fileURLToPath(import.meta.url));
loadEnv({ path: join(__dirname, "..", ".env.local") });
const OUT_DIR = join(__dirname, "..", "public", "static", "audio");

const CONTROL_VOICE = "Matthew";
const ENGINE = "neural";

const CLIPS = [
  {
    file: "radio-stage-1.mp3",
    text:
      "Unit 5, this is Control. Please proceed with full building lock-up. Ensure all entry and exit points are secured and report any irregularities. Over.",
  },
  {
    file: "radio-stage-2.mp3",
    text:
      "Copy that, Unit 5. Be advised — report immediately if you observe any signs of forced entry, suspicious activity, or property damage. Safety is your priority. Over.",
  },
  {
    file: "radio-stage-4.mp3",
    text:
      "Unit 5, do not enter the area if you suspect a break-in. Maintain a safe distance and preserve the scene. Contact police immediately and provide full details. Over.",
  },
  {
    file: "witness-intro.mp3",
    text:
      "You are a licensed security guard working at a retail store. While monitoring the floor, you observe a customer select merchandise, conceal it under their clothing, and proceed past all points of sale without making any attempt to pay. You maintain visual contact throughout and confirm with staff that the item has not been purchased. The individual exits the store. At this point, you have reasonable grounds to believe a theft has occurred.",
  },
  {
    file: "witness-stop-1.mp3",
    text:
      "The clip has reached the decision point. Because you maintained continuity of observation and the person passed all points of sale, you can now decide how to act within your authority and site policy.",
  },
  {
    file: "witness-stage-2.mp3",
    text:
      "As you approach to arrest the suspect and inform the individual they are being detained, they respond: Wait, I just forgot to pay. I was literally turning around to go back inside. Their tone is calm, and they are not resisting.",
  },
  {
    file: "witness-stage-3.mp3",
    text:
      "A coworker informs you that the individual may have additional unpaid merchandise in their vehicle outside. The suspect is now detained and waiting.",
  },
  {
    file: "witness-stage-4.mp3",
    text:
      "While waiting, the suspect says: Can I please call my children? They are waiting for me.",
  },
];

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

async function main() {
  const region = process.env.AWS_REGION ?? "us-west-2";
  const client = new PollyClient({ region });
  mkdirSync(OUT_DIR, { recursive: true });

  for (const clip of CLIPS) {
    process.stdout.write(`→ ${clip.file}… `);
    const res = await client.send(
      new SynthesizeSpeechCommand({
        Engine: ENGINE,
        VoiceId: CONTROL_VOICE,
        OutputFormat: "mp3",
        Text: clip.text,
      }),
    );
    if (!res.AudioStream) throw new Error("No AudioStream in Polly response");
    const buf = await streamToBuffer(res.AudioStream);
    writeFileSync(join(OUT_DIR, clip.file), buf);
    process.stdout.write(`${buf.length} bytes\n`);
  }

  console.log(`\n✓ Wrote ${CLIPS.length} MP3s to ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
