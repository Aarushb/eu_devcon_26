import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scenarios } from "@/lib/db/schema";
import { RadioScenario } from "./RadioScenario";

export const dynamic = "force-dynamic";

export default async function RadioPage() {
  const [scenario] = await db
    .select()
    .from(scenarios)
    .where(eq(scenarios.slug, "radio-trespass-call"))
    .limit(1);

  if (!scenario) {
    return (
      <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
        No radio scenario seeded. Run <code>npm run db:seed</code>.
      </p>
    );
  }

  const content = scenario.content as {
    narrative?: string;
    questions: {
      id: string;
      body: string;
      options: string[];
      correct: string;
      explanation: string;
    }[];
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-widest text-[var(--accent)]">Scenario A</p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{scenario.title}</h1>
        <p className="mt-2 text-slate-700 max-w-prose">
          Listen to the dispatch call and answer two classification questions. If you get one wrong, the
          replay button and full transcript will appear so you can study the cue you missed.
        </p>
      </header>

      <RadioScenario
        title={scenario.title}
        audioFile={scenario.audioFile}
        transcript={scenario.transcript}
        narrative={content.narrative}
        questions={content.questions}
      />
    </div>
  );
}
