import Link from "next/link";
import { db } from "@/lib/db/client";
import { modules } from "@/lib/db/schema";
import { asc } from "drizzle-orm";
import { getOrCreateSession, fluencyPercent } from "@/lib/session";
import { LanguagePicker } from "@/components/LanguagePicker";
import { LanguageProgressBar } from "@/components/LanguageProgressBar";
import { ProgressRing } from "@/components/ProgressRing";
import { scaffoldModeFor } from "@/lib/modules";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getOrCreateSession();
  const moduleRows = await db.select().from(modules).orderBy(asc(modules.number));
  const fluency = fluencyPercent(session.moduleProgress);

  const completedCount = moduleRows.filter(
    (m) => session.moduleProgress?.[String(m.number)]?.completed,
  ).length;
  const progressPercent =
    moduleRows.length === 0 ? 0 : Math.round((completedCount / moduleRows.length) * 100);
  const currentModule =
    moduleRows.find((m) => !session.moduleProgress?.[String(m.number)]?.completed) ??
    moduleRows[moduleRows.length - 1] ??
    null;
  const lastStudied = [...moduleRows]
    .reverse()
    .find((m) => session.moduleProgress?.[String(m.number)]);

  return (
    <div className="space-y-8">
      <header>
        <h1>Dashboard</h1>
        <p className="text-base text-[var(--foreground)]">
          Track your progress through the Alberta Basic Security Training modules and practice
          exam-style scenarios.
        </p>
      </header>

      <section className="grid lg:grid-cols-[1.4fr_1fr] gap-6 items-stretch">
        <div className="panel">
          <h2 className="!mb-4">Learning progress</h2>
          <div className="grid sm:grid-cols-[auto_1fr] gap-6 items-center">
            <ProgressRing percent={progressPercent} />
            <div>
              {currentModule ? (
                <>
                  <p className="text-sm text-[var(--border-strong)] mb-1">
                    Continue with module {currentModule.number}
                  </p>
                  <h3 className="text-xl font-bold mb-3 leading-snug">{currentModule.title}</h3>
                  <Link href={`/modules/${currentModule.number}`} className="btn-call no-underline">
                    Continue
                  </Link>
                </>
              ) : (
                <p>No modules available.</p>
              )}
              {lastStudied ? (
                <p className="mt-4 text-sm text-[var(--border-strong)]">
                  Last studied: Module {lastStudied.number}
                </p>
              ) : null}
              <p className="mt-2 text-sm text-[var(--border-strong)]">
                {completedCount} of {moduleRows.length} modules complete
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-rows-2 gap-4">
          <div className="panel">
            <div className="flex items-start gap-3">
              <ChartIcon />
              <div className="flex-1">
                <h3 className="!text-lg !mb-1">Review learning</h3>
                <p className="text-sm text-[var(--foreground)] mb-3">
                  Browse all modules and revisit topics you want to practice.
                </p>
                <Link href="#modules" className="btn-primary no-underline">
                  Explore
                </Link>
              </div>
            </div>
          </div>
          <div className="panel bg-[var(--surface-muted)]">
            <div className="flex items-start gap-3">
              <ExamIcon />
              <div className="flex-1">
                <h3 className="!text-lg !mb-1">Test your knowledge</h3>
                <p className="text-sm text-[var(--foreground)] mb-3">
                  Write a graded incident report against the ABST rubric.
                </p>
                <Link href="/report" className="btn-call no-underline">
                  Start exam
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-[2fr_1fr] gap-4 items-stretch">
        <LanguageProgressBar />
        <LanguagePicker initialLanguage={session.language as "en" | "hi"} />
      </div>

      <section id="modules" aria-labelledby="modules-heading">
        <h2 id="modules-heading">Training modules</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 list-none p-0">
          {moduleRows.map((m) => {
            const mode = scaffoldModeFor(m.number);
            const progress = session.moduleProgress?.[String(m.number)];
            return (
              <li key={m.id}>
                <Link
                  href={`/modules/${m.number}`}
                  className="block panel hover:border-[var(--primary)] no-underline h-full"
                >
                  <h3 className="!text-base !mt-0 leading-snug text-[var(--link)] underline">
                    Module {m.number}: {m.title}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--foreground)]">
                    {mode === "dual-pane" && "Dual-pane English + Hindi"}
                    {mode === "tooltip" && "Tooltips on legal terms"}
                    {mode === "english-only" && "English only"}
                  </p>
                  {progress ? (
                    <p className="mt-2 text-sm font-bold">
                      {progress.completed
                        ? "✓ Completed"
                        : `In progress — ${progress.answered} answered`}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="scenarios-heading">
        <h2 id="scenarios-heading">Exam-style scenarios</h2>
        <ul className="grid sm:grid-cols-3 gap-4 list-none p-0">
          <li>
            <Link href="/scenarios/radio" className="block panel hover:border-[var(--primary)] no-underline h-full">
              <h3 className="!text-base !mt-0 text-[var(--link)] underline">Radio dispatch</h3>
              <p className="mt-2 text-sm">
                Listen to a dispatch call and classify the incident.
              </p>
            </Link>
          </li>
          <li>
            <Link href="/scenarios/witness" className="block panel hover:border-[var(--primary)] no-underline h-full">
              <h3 className="!text-base !mt-0 text-[var(--link)] underline">Witness incident</h3>
              <p className="mt-2 text-sm">
                Respond to a witness using your voice or text. Branching, AI-graded.
              </p>
            </Link>
          </li>
          <li>
            <Link href="/report" className="block panel bg-[var(--surface-muted)] hover:border-[var(--primary)] no-underline h-full">
              <h3 className="!text-base !mt-0 text-[var(--link)] underline">Incident report (final)</h3>
              <p className="mt-2 text-sm">
                Write a legally defensible incident report. AI-graded against the ABST rubric.
              </p>
            </Link>
          </li>
        </ul>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[var(--border)]">
        <p className="text-sm text-[var(--muted-text)]">
          Current English fluency support: <strong>{fluency}%</strong>
        </p>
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

function ChartIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden
      className="shrink-0 text-[var(--primary)]"
    >
      <rect x="2" y="2" width="36" height="36" rx="2" stroke="currentColor" strokeWidth="2" />
      <path
        d="M8 28L15 20L21 24L30 12"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="15" cy="20" r="1.8" fill="currentColor" />
      <circle cx="21" cy="24" r="1.8" fill="currentColor" />
      <circle cx="30" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}

function ExamIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden
      className="shrink-0 text-[var(--border-strong)]"
    >
      <path
        d="M8 4H24L32 12V36H8V4Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M24 4V12H32" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path
        d="M13 20H27M13 26H27M13 32H21"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
