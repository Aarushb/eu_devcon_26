import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scenarios, type ScenarioStage } from "@/lib/db/schema";
import { RadioDispatchScenario } from "./RadioDispatchScenario";
import { BreadcrumbHome } from "@/components/BreadcrumbHome";

export const dynamic = "force-dynamic";

export default async function RadioPage() {
  const [scenario] = await db
    .select()
    .from(scenarios)
    .where(eq(scenarios.slug, "radio-trespass-call"))
    .limit(1);

  if (!scenario) {
    return (
      <div className="alert alert-warning">
        <strong className="alert-title">No radio scenario seeded.</strong>
        <p className="m-0 text-sm">
          Run <code>npm run db:seed</code> to populate scenarios.
        </p>
      </div>
    );
  }

  const content = scenario.content as {
    scene?: string;
    facts?: Record<string, string>;
    stageAudio?: Record<string, string>;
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
            Radio scenario
          </li>
        </ol>
      </nav>

      <header>
        <h1>{scenario.title}</h1>
        <p className="text-base text-[var(--foreground)] max-w-prose">
          Control will radio you. Press the mic and respond as Unit 5 in your own voice — your
          replies are graded against ABST radio etiquette and reporting standards.
        </p>
      </header>

      <RadioDispatchScenario
        scene={content.scene}
        facts={content.facts ?? {}}
        stages={scenario.stages as ScenarioStage[]}
        stageAudio={content.stageAudio ?? {}}
      />
    </div>
  );
}
