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
      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol className="flex flex-wrap gap-2 list-none p-0 m-0">
          <li>
            <Link href="/">Home</Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link href="/#modules">Training modules</Link>
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-[var(--foreground)]">
            Module {number}
          </li>
        </ol>
      </nav>

      <header>
        <h1>Module {number}: {moduleRow.title}</h1>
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
          <h2 id="questions-heading">Practice questions</h2>
          <span className="text-sm text-[var(--muted-text)]">{moduleQuestions.length} total</span>
        </div>
        {moduleQuestions.length === 0 ? (
          <div className="alert alert-warning">
            <strong className="alert-title">No questions seeded for this module yet.</strong>
            <p className="m-0 text-sm">
              Drop content into <code>content/seed.json</code> or <code>content/questions.txt</code>{" "}
              and re-run <code>npm run db:seed</code>.
            </p>
          </div>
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

      <nav
        aria-label="Module navigation"
        className="flex justify-between pt-4 border-t border-[var(--border)]"
      >
        {number > 1 ? (
          <Link href={`/modules/${number - 1}`} className="text-sm">
            ← Module {number - 1}
          </Link>
        ) : (
          <span />
        )}
        {number < 7 ? (
          <Link href={`/modules/${number + 1}`} className="text-sm">
            Module {number + 1} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
