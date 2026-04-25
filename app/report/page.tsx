import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scenarios } from "@/lib/db/schema";
import { ReportEditor } from "./ReportEditor";
import { BreadcrumbHome } from "@/components/BreadcrumbHome";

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
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol className="flex flex-wrap gap-2 list-none p-0 m-0">
          <li>
            <BreadcrumbHome />
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-[var(--foreground)]">
            Incident report
          </li>
        </ol>
      </nav>

      <header>
        <h1>Incident report</h1>
        <p className="text-base text-[var(--foreground)] max-w-prose">
          Write your official incident report for this event. Use professional language, include
          all relevant facts, and cite the applicable law. Your report is graded against the ABST
          rubric: completeness, language objectivity, legal accuracy, and professional clarity.
        </p>
      </header>

      <section className="panel" aria-label="Incident facts">
        <h2 className="!text-base !mt-0 !mb-3">Incident facts</h2>
        {Object.keys(facts).length > 0 ? (
          <FactsGrid facts={facts} />
        ) : (
          <p className="text-sm text-[var(--muted-text)] m-0">
            [Placeholder — seed the witness scenario to populate facts]
          </p>
        )}
      </section>

      <ReportEditor facts={factsBlock} scenarioId={scenario?.id ?? null} />
    </div>
  );
}

function FactsGrid({ facts }: { facts: Record<string, string> }) {
  const HIGHLIGHTED = new Set(["time", "date", "location", "witness", "subject_description"]);
  return (
    <dl className="grid sm:grid-cols-2 gap-x-4 gap-y-3 m-0">
      {Object.entries(facts).map(([k, v]) => {
        const isKey = HIGHLIGHTED.has(k);
        return (
          <div key={k}>
            <dt className="text-xs font-bold uppercase tracking-wide text-[var(--muted-text)] capitalize">
              {k.replace(/_/g, " ")}
            </dt>
            <dd
              className={`m-0 ${
                isKey
                  ? "text-base font-bold text-[var(--primary)]"
                  : "text-sm text-[var(--foreground)]"
              }`}
            >
              {v}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
