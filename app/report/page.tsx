import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scenarios } from "@/lib/db/schema";
import { ReportEditor } from "./ReportEditor";

export const dynamic = "force-dynamic";

export default async function ReportPage() {
  const [scenario] = await db
    .select()
    .from(scenarios)
    .where(eq(scenarios.slug, "witness-store-robbery"))
    .limit(1);

  const facts = (scenario?.content as { facts?: Record<string, string> } | undefined)?.facts ?? {};
  const factsBlock = Object.entries(facts)
    .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
    .join("\n");

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-widest text-[var(--accent)]">Final exam practice</p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Incident Report</h1>
        <p className="mt-2 text-slate-700 max-w-prose">
          Write your official incident report for this event. Use professional language, include all relevant
          facts, and cite the applicable law. Your report is graded against the ABST rubric: completeness,
          language objectivity, legal accuracy, and professional clarity.
        </p>
      </header>

      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm">
        <h2 className="font-semibold mb-2">Incident facts</h2>
        {factsBlock ? (
          <pre className="whitespace-pre-wrap text-slate-700 font-sans">{factsBlock}</pre>
        ) : (
          <p className="text-slate-500">[Placeholder — seed the witness scenario to populate facts]</p>
        )}
      </section>

      <ReportEditor facts={factsBlock} scenarioId={scenario?.id ?? null} />
    </div>
  );
}
