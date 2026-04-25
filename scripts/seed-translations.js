// Reads scripts/output/hindi.json and updates modules.description_hi.
// Idempotent — safe to re-run.

import "dotenv/config";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import postgres from "postgres";

const FILE = join(process.cwd(), "scripts", "output", "hindi.json");
if (!existsSync(FILE)) {
  console.error("scripts/output/hindi.json not found. Run `npm run translate:hindi` first.");
  process.exit(1);
}

const data = JSON.parse(readFileSync(FILE, "utf8"));
const sql = postgres(
  process.env.DATABASE_URL ?? "postgres://guardready:guardready@localhost:5432/guardready",
);

let updated = 0;
for (const [id, payload] of Object.entries(data)) {
  if (!payload.description_hi) continue;
  await sql`UPDATE modules SET description_hi = ${payload.description_hi} WHERE id = ${id}`;
  updated++;
  console.log(`✓ Module ${payload.number} updated`);
}

console.log(`\nUpdated ${updated} modules.`);
await sql.end();
