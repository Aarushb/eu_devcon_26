import { MODULE_TITLES, scaffoldModeFor } from "@/lib/modules";

type Mode = "dual-pane" | "tooltip" | "english-only";

const MODE_LABEL: Record<Mode, string> = {
  "dual-pane": "Dual-pane (English + Hindi)",
  tooltip: "Tooltip support",
  "english-only": "English only",
};

const MODE_FILL: Record<Mode, string> = {
  "dual-pane": "bg-[var(--primary)]",
  tooltip: "bg-[#7ea0c4]",
  "english-only": "bg-[var(--border)]",
};

export function LanguageProgressBar({ activeModule }: { activeModule?: number }) {
  const moduleNumbers = Object.keys(MODULE_TITLES).map((n) => Number.parseInt(n, 10));
  const modes: Mode[] = ["dual-pane", "tooltip", "english-only"];

  return (
    <section
      aria-label="English Fluency Progress"
      className="panel"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h2 className="!text-lg !mb-0">English fluency progress</h2>
        <span className="text-sm text-[var(--muted-text)]">
          Hindi support fades as you advance
        </span>
      </div>
      <ol
        className="flex items-center gap-1 list-none p-0"
        aria-label={`Modules 1 through ${moduleNumbers.length}`}
      >
        {moduleNumbers.map((n, i) => {
          const mode = scaffoldModeFor(n) as Mode;
          const isActive = activeModule === n;
          return (
            <li key={n} className="flex-1 flex flex-col items-center text-xs">
              <div
                aria-hidden
                className={`h-2 w-full ${MODE_FILL[mode]} ${
                  isActive ? "ring-2 ring-offset-1 ring-[var(--primary)]" : ""
                } ${i === 0 ? "rounded-l" : ""} ${
                  i === moduleNumbers.length - 1 ? "rounded-r" : ""
                }`}
              />
              <span className="mt-2 font-bold text-[var(--foreground)]">M{n}</span>
            </li>
          );
        })}
      </ol>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--foreground)] list-none p-0">
        {modes.map((mode) => (
          <li key={mode} className="inline-flex items-center gap-2">
            <span aria-hidden className={`inline-block h-2.5 w-4 rounded-sm ${MODE_FILL[mode]}`} />
            {MODE_LABEL[mode]}
          </li>
        ))}
      </ul>
    </section>
  );
}
