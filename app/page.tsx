import Link from "next/link";
import { db } from "@/lib/db/client";
import { modules } from "@/lib/db/schema";
import { asc } from "drizzle-orm";
import { getOrCreateSession, fluencyPercent } from "@/lib/session";
import { LanguagePicker } from "@/components/LanguagePicker";
import { LanguageProgressBar } from "@/components/LanguageProgressBar";
import { scaffoldModeFor } from "@/lib/modules";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getOrCreateSession();
  const moduleRows = await db.select().from(modules).orderBy(asc(modules.number));
  const fluency = fluencyPercent(session.moduleProgress);

  return (
    <div className="space-y-8">
      <section className="grid md:grid-cols-[1fr_320px] gap-6 items-start">
        <div>
          <p className="text-xs uppercase tracking-widest text-[var(--accent)] font-semibold">
            Alberta Basic Security Training
          </p>
          <h1 className="text-3xl md:text-4xl font-bold mt-1 tracking-tight">
            Pass the ABST exam — and be ready for the job.
          </h1>
          <p className="mt-3 text-slate-700 max-w-prose">
            GuardReady walks you through all 7 ABST modules with built-in support for non-native English
            speakers. Practice radio dispatch comprehension, witness scenarios, and incident report writing —
            graded the way an examiner would grade them.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full border border-[var(--border)] bg-white px-3 py-1">
              Fluency: <strong>{fluency}%</strong>
            </span>
            <span className="rounded-full border border-[var(--border)] bg-white px-3 py-1">
              Modules: {moduleRows.length}
            </span>
          </div>
        </div>
        <LanguagePicker />
      </section>

      <LanguageProgressBar />

      <section>
        <h2 className="text-lg font-semibold mb-3">Modules</h2>
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {moduleRows.map((m) => {
            const mode = scaffoldModeFor(m.number);
            const progress = session.moduleProgress?.[String(m.number)];
            return (
              <li key={m.id}>
                <Link
                  href={`/modules/${m.number}`}
                  className="block rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--primary)] focus-visible:border-[var(--primary)]"
                >
                  <p className="text-xs uppercase tracking-wide text-slate-500">Module {m.number}</p>
                  <h3 className="font-semibold mt-1 leading-snug">{m.title}</h3>
                  <p className="mt-2 text-xs text-slate-600">
                    {mode === "dual-pane" && "Dual-pane EN + HI"}
                    {mode === "tooltip" && "Tooltips on legal terms"}
                    {mode === "english-only" && "English-only"}
                  </p>
                  {progress ? (
                    <p className="mt-2 text-xs">
                      {progress.completed ? "✓ Completed" : `In progress · ${progress.answered} answered`}
                    </p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="grid sm:grid-cols-3 gap-3">
        <Link
          href="/scenarios/radio"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--primary)]"
        >
          <p className="text-xs uppercase tracking-wide text-slate-500">Scenario A</p>
          <h3 className="font-semibold mt-1">Radio Dispatch</h3>
          <p className="text-xs text-slate-600 mt-1">
            Listen to a dispatch call and classify the incident.
          </p>
        </Link>
        <Link
          href="/scenarios/witness"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--primary)]"
        >
          <p className="text-xs uppercase tracking-wide text-slate-500">Scenario B</p>
          <h3 className="font-semibold mt-1">Witness Incident</h3>
          <p className="text-xs text-slate-600 mt-1">
            Respond to a witness using your voice or text. Branching, AI-graded.
          </p>
        </Link>
        <Link
          href="/report"
          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--primary)]"
        >
          <p className="text-xs uppercase tracking-wide text-slate-500">Final Test</p>
          <h3 className="font-semibold mt-1">Incident Report</h3>
          <p className="text-xs text-slate-600 mt-1">
            Write a legally defensible incident report. AI-graded against the ABST rubric.
          </p>
        </Link>
      </section>
    </div>
  );
}
