// Reads module concept text from the DB, calls Amazon Translate (target: hi),
// writes scripts/output/hindi.json. Errors per item do not abort the batch.
//
// Run AFTER configuring AWS creds in .env.local:
//   npm run translate:hindi

import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";
import { TranslateClient, TranslateTextCommand } from "@aws-sdk/client-translate";

const OUT_DIR = join(process.cwd(), "scripts", "output");
const OUT_FILE = join(OUT_DIR, "hindi.json");
mkdirSync(OUT_DIR, { recursive: true });

if (!process.env.AWS_ACCESS_KEY_ID) {
  console.error("AWS_ACCESS_KEY_ID missing — set credentials before running this script.");
  process.exit(1);
}

const sql = postgres(
  process.env.DATABASE_URL ?? "postgres://guardready:guardready@localhost:5432/guardready",
);
const client = new TranslateClient({ region: process.env.AWS_REGION ?? "us-east-1" });

const rows = await sql`SELECT id, number, title, description_en FROM modules ORDER BY number`;
const out = {};

for (const row of rows) {
  try {
    const cmd = new TranslateTextCommand({
      Text: row.description_en,
      SourceLanguageCode: "en",
      TargetLanguageCode: "hi",
    });
    const res = await client.send(cmd);
    out[row.id] = {
      number: row.number,
      title: row.title,
      description_hi: res.TranslatedText,
    };
    console.log(`✓ Module ${row.number}: ${row.title}`);
  } catch (err) {
    console.error(`✗ Module ${row.number} failed:`, err.message);
    out[row.id] = { number: row.number, title: row.title, description_hi: null, error: err.message };
  }
}

writeFileSync(OUT_FILE, JSON.stringify(out, null, 2));
console.log(`\nWrote ${OUT_FILE}.`);
console.log("Run `npm run seed:translations` to push translations into the DB.");
await sql.end();
