import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { reportSubmissions } from "@/lib/db/schema";
import type { ReportFeedback } from "@/lib/bedrock";
import { RubricBar, AnnotatedReport } from "@/components/AnnotatedFeedback";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";

export default async function SummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db.select().from(reportSubmissions).where(eq(reportSubmissions.id, id)).limit(1);
  if (!row) notFound();

  const feedback = row.feedback as ReportFeedback | null;

  return (
    <div className="space-y-6">
      <PrintButton />

      <header>
        <p className="text-xs uppercase tracking-widest text-slate-500">Final submission</p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Incident Report Summary</h1>
        <p className="text-xs text-slate-500 mt-1">
          Submitted {new Date(row.submittedAt).toLocaleString()}
        </p>
      </header>

      {feedback ? <RubricBar feedback={feedback} /> : null}

      <article className="rounded-xl border border-[var(--border)] bg-white p-5">
        <h2 className="font-semibold mb-2">Report</h2>
        <p className="whitespace-pre-line text-sm leading-relaxed">{row.content}</p>
      </article>

      {feedback ? (
        <section>
          <h2 className="font-semibold mb-2">Examiner annotations</h2>
          <AnnotatedReport report={row.content} feedback={feedback} />
        </section>
      ) : null}
    </div>
  );
}
