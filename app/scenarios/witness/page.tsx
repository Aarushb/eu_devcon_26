import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scenarios } from "@/lib/db/schema";
import { WitnessScenario } from "./WitnessScenario";
import { BreadcrumbHome } from "@/components/BreadcrumbHome";

export const dynamic = "force-dynamic";

export default async function WitnessPage() {
  const [scenario] = await db
    .select()
    .from(scenarios)
    .where(eq(scenarios.slug, "witness-store-robbery"))
    .limit(1);

  if (!scenario) {
    return (
      <div className="alert alert-warning">
        <strong className="alert-title">No witness scenario seeded.</strong>
        <p className="m-0 text-sm">
          Run <code>npm run db:seed</code> to populate scenarios.
        </p>
      </div>
    );
  }

  const content = scenario.content as {
    scene?: string;
    opening_speech?: string;
    facts?: Record<string, string>;
  };

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol className="flex flex-wrap gap-2 list-none p-0 m-0">
          <li>
            <BreadcrumbHome />
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-[var(--foreground)]">
            Witness scenario
          </li>
        </ol>
      </nav>

      <header>
        <h1>{scenario.title}</h1>
        <p className="text-base text-[var(--foreground)] max-w-prose">
          Watch the incident video. The scenario pauses at key moments for narration and
          multiple-choice decisions based on ABST expectations.
        </p>
      </header>

      <WitnessScenario
        scenarioId={scenario.id}
        scene={content.scene}
        openingSpeech={content.opening_speech}
        facts={content.facts ?? {}}
      />
    </div>
  );
}
