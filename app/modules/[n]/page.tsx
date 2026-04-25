import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { modules, questions } from "@/lib/db/schema";
import { scaffoldModeFor } from "@/lib/modules";
import { ConceptRenderer } from "@/components/ConceptRenderer";
import { LanguageProgressBar } from "@/components/LanguageProgressBar";
import { ModuleQuestionList } from "./QuestionList";

export const dynamic = "force-dynamic";

export default async function ModulePage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const number = Number.parseInt(n, 10);
  if (!Number.isFinite(number) || number < 1 || number > 7) notFound();

  const [moduleRow] = await db.select().from(modules).where(eq(modules.number, number)).limit(1);
  if (!moduleRow) notFound();

  const moduleQuestions = await db
    .select()
    .from(questions)
    .where(eq(questions.moduleId, moduleRow.id))
    .orderBy(asc(questions.orderIndex));

  const mode = scaffoldModeFor(number);

  return (
    <div className="space-y-6">
      <nav className="text-xs text-slate-600">
        <Link href="/" className="hover:underline">Home</Link>
        <span className="mx-1" aria-hidden>›</span>
        <span>Module {number}</span>
      </nav>

      <header>
        <p className="text-xs uppercase tracking-widest text-slate-500">Module {number}</p>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{moduleRow.title}</h1>
      </header>

      <LanguageProgressBar activeModule={number} />

      <ConceptRenderer
        mode={mode}
        english={moduleRow.descriptionEn}
        hindi={moduleRow.descriptionHi}
        terms={moduleRow.terms ?? []}
      />

      <section aria-labelledby="questions-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="questions-heading" className="text-lg font-semibold">Practice questions</h2>
          <span className="text-xs text-slate-500">{moduleQuestions.length} total</span>
        </div>
        {moduleQuestions.length === 0 ? (
          <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            No questions seeded for this module yet. Drop content into <code>content/seed.json</code> or{" "}
            <code>content/questions.txt</code> and re-run <code>npm run db:seed</code>.
          </p>
        ) : (
          <ModuleQuestionList
            moduleNumber={number}
            questions={moduleQuestions.map((q) => ({
              id: q.id,
              type: q.type,
              body: q.body,
              options: q.options,
              correctAnswer: q.correctAnswer,
              explanationEn: q.explanationEn,
              languageNote: q.languageNote,
            }))}
          />
        )}
      </section>

      <nav className="flex justify-between pt-4 border-t border-[var(--border)]">
        {number > 1 ? (
          <Link href={`/modules/${number - 1}`} className="text-sm text-[var(--primary)] hover:underline">
            ← Module {number - 1}
          </Link>
        ) : <span />}
        {number < 7 ? (
          <Link href={`/modules/${number + 1}`} className="text-sm text-[var(--primary)] hover:underline">
            Module {number + 1} →
          </Link>
        ) : <span />}
      </nav>
    </div>
  );
}
