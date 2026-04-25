import { MODULE_TITLES, scaffoldModeFor } from "@/lib/modules";

export function LanguageProgressBar({ activeModule }: { activeModule?: number }) {
  const modules = Object.keys(MODULE_TITLES).map((n) => Number.parseInt(n, 10));
  return (
    <section
      aria-label="English Fluency Progress"
      className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
    >
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-sm font-semibold tracking-tight">English Fluency Progress</h2>
        <span className="text-xs text-slate-500">Hindi support fades as you advance</span>
      </div>
      <ol className="grid grid-cols-7 gap-1" aria-label="Modules 1 through 7">
        {modules.map((n) => {
          const mode = scaffoldModeFor(n);
          const isActive = activeModule === n;
          const tone =
            mode === "dual-pane"
              ? "bg-amber-200"
              : mode === "tooltip"
                ? "bg-sky-200"
                : "bg-emerald-300";
          return (
            <li key={n} className="flex flex-col items-center text-[11px]">
              <span
                aria-hidden
                className={`block h-2 w-full rounded ${tone} ${
                  isActive ? "ring-2 ring-[var(--primary)]" : ""
                }`}
              />
              <span className="mt-1 text-slate-700">M{n}</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600">
        <Legend color="bg-amber-200" label="Dual-pane (EN + HI)" />
        <Legend color="bg-sky-200" label="Tooltip support" />
        <Legend color="bg-emerald-300" label="English only" />
      </div>
    </section>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span aria-hidden className={`inline-block h-2 w-3 rounded ${color}`} />
      {label}
    </span>
  );
}
