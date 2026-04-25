import Link from "next/link";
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
      <div className="alert alert-warning">
        <strong className="alert-title">No radio scenario seeded.</strong>
        <p className="m-0 text-sm">
          Run <code>npm run db:seed</code> to populate scenarios.
        </p>
      </div>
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
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol className="flex flex-wrap gap-2 list-none p-0 m-0">
          <li>
            <Link href="/">Home</Link>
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
          Listen to the dispatch call and answer two classification questions. If you get one wrong,
          the replay button and full transcript will appear so you can study the cue you missed.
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
