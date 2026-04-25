import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scenarios, type ScenarioStage } from "@/lib/db/schema";
import { WitnessScenario } from "./WitnessScenario";

export const dynamic = "force-dynamic";

export default async function WitnessPage() {
  const [scenario] = await db
    .select()
    .from(scenarios)
    .where(eq(scenarios.slug, "witness-store-robbery"))
    .limit(1);

  if (!scenario) {
    return (
      <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
        No witness scenario seeded. Run <code>npm run db:seed</code>.
      </p>
    );
  }

  const content = scenario.content as {
    scene?: string;
    opening_speech?: string;
    facts?: Record<string, string>;
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-widest text-[var(--accent)]">Scenario B</p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{scenario.title}</h1>
        <p className="mt-2 text-slate-700 max-w-prose">
          A witness is in front of you. Respond using your voice or by typing. Your answer is graded against
          ABST criteria. If your response is incomplete, the situation will escalate.
        </p>
      </header>

      <WitnessScenario
        scenarioId={scenario.id}
        scene={content.scene}
        openingSpeech={content.opening_speech}
        facts={content.facts ?? {}}
        imageFile={scenario.imageFile}
        videoFile={scenario.videoFile}
        stages={scenario.stages as ScenarioStage[]}
      />
    </div>
  );
}
