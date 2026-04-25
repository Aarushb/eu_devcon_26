import "dotenv/config";
import { runSeed } from "../lib/seed-runner";

async function main(): Promise<void> {
  console.log("→ Seeding content tables…");
  const result = await runSeed();
  console.log(
    `✓ Seed complete — ${result.modules} modules, ${result.questions} questions, ${result.scenarios} scenarios.`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
