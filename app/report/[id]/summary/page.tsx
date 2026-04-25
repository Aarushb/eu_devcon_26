import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { reportSubmissions } from "@/lib/db/schema";
import type { ReportFeedback } from "@/lib/bedrock";
import { RubricBar, AnnotatedReport } from "@/components/AnnotatedFeedback";
import { PrintButton } from "./PrintButton";
import { BreadcrumbHome } from "@/components/BreadcrumbHome";

export const dynamic = "force-dynamic";

export default async function SummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.select().from(reportSubmissions).where(eq(reportSubmissions.id, id)).limit(1);
  if (!row) notFound();

  const feedback = row.feedback as ReportFeedback | null;

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="breadcrumb no-print">
        <ol className="flex flex-wrap gap-2 list-none p-0 m-0">
          <li>
            <BreadcrumbHome />
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link href="/report">Incident report</Link>
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-[var(--foreground)]">
            Summary
          </li>
        </ol>
      </nav>

      <PrintButton />

      <header>
        <h1>Incident report summary</h1>
        <p className="text-sm text-[var(--muted-text)]">
          Submitted {new Date(row.submittedAt).toLocaleString()}
        </p>
      </header>

      {feedback ? <RubricBar feedback={feedback} /> : null}

      <article className="panel">
        <h2 className="!text-base !mt-0 !mb-2">Report</h2>
        <p className="whitespace-pre-line text-base leading-relaxed m-0">{row.content}</p>
      </article>

      {feedback ? (
        <section>
          <h2>Examiner annotations</h2>
          <AnnotatedReport report={row.content} feedback={feedback} />
        </section>
      ) : null}
    </div>
  );
}
