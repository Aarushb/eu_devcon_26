import Link from "next/link";
import { db } from "@/lib/db/client";
import { modules } from "@/lib/db/schema";
import { asc } from "drizzle-orm";
import { getOrCreateSession } from "@/lib/session";
import { ProgressRing } from "@/components/ProgressRing";

export const dynamic = "force-dynamic";

function formatTouched(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default async function HomePage() {
  const session = await getOrCreateSession();
  const moduleRows = await db.select().from(modules).orderBy(asc(modules.number));

  const completedCount = moduleRows.filter(
    (m) => session.moduleProgress?.[String(m.number)]?.completed,
  ).length;
  const progressPercent =
    moduleRows.length === 0 ? 0 : Math.round((completedCount / moduleRows.length) * 100);
  const currentModule =
    moduleRows.find((m) => !session.moduleProgress?.[String(m.number)]?.completed) ??
    moduleRows[moduleRows.length - 1] ??
    null;

  return (
    <div className="space-y-8">
      <header>
        <h1>Dashboard</h1>
        <p className="text-base text-[var(--foreground)]">
          Track your progress through the Alberta Basic Security Training modules and practice
          exam-style scenarios.
        </p>
      </header>

      <section className="panel !p-8">
        <div className="flex items-baseline justify-between gap-4 mb-6 pb-4 border-b border-[var(--border)]">
          <h2 className="!m-0">Learning progress</h2>
          <p className="text-sm text-[var(--muted-text)] m-0 tabular-nums">
            {completedCount} of {moduleRows.length} modules complete
          </p>
        </div>

        <div className="grid lg:grid-cols-[auto_1fr_auto] gap-8 lg:gap-10 items-center">
          <div className="justify-self-center lg:justify-self-start">
            <ProgressRing percent={progressPercent} />
          </div>

          <div className="min-w-0">
            {currentModule ? (
              <>
                <p className="text-xs uppercase tracking-wider text-[var(--muted-text)] font-bold mb-2">
                  Continue with module {currentModule.number}
                </p>
                <h3 className="text-2xl font-bold mb-5 leading-snug">{currentModule.title}</h3>
                <Link href={`/modules/${currentModule.number}`} className="btn-call no-underline">
                  Continue learning
                </Link>
              </>
            ) : (
              <p className="m-0">No modules available.</p>
            )}
          </div>

          <div className="lg:max-w-[14rem] w-full bg-[var(--surface-muted)] border border-[var(--border)] rounded-sm p-5">
            <p className="text-xs uppercase tracking-wider text-[var(--muted-text)] font-bold mb-2">
              When you&apos;re ready
            </p>
            <h3 className="!text-base !mt-0 mb-4 leading-snug">Take the practice exam</h3>
            <Link href="/report" className="btn-cta no-underline w-full">
              Take exam
            </Link>
          </div>
        </div>
      </section>

      <section id="modules" aria-labelledby="modules-heading">
        <h2 id="modules-heading">Training modules</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none p-0">
          {moduleRows.map((m) => {
            const progress = session.moduleProgress?.[String(m.number)];
            const touched = formatTouched(progress?.lastTouchedAt);
            return (
              <li key={m.id}>
                <Link
                  href={`/modules/${m.number}`}
                  className="block panel panel-link no-underline h-full"
                >
                  <h3 className="panel-link-title !text-base !mt-0 leading-snug text-[var(--link)] underline">
                    Module {m.number}: {m.title}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--foreground)]">
                    Study the core concepts and answer practice questions.
                  </p>
                  {progress ? (
                    <p className="mt-2 text-sm font-bold">
                      {progress.completed
                        ? "✓ Completed"
                        : `In progress — ${progress.answered} answered`}
                    </p>
                  ) : null}
                  {touched ? (
                    <p className="mt-1 text-xs text-[var(--muted-text)]">Last opened {touched}</p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[var(--border)]">
        <dl className="text-sm text-[var(--muted-text)] flex gap-2 m-0">
          <dt className="font-bold">Date modified:</dt>
          <dd className="m-0">
            <time dateTime="2026-04-25">2026-04-25</time>
          </dd>
        </dl>
      </div>
    </div>
  );
}
