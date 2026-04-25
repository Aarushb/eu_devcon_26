"use client";

import { useState } from "react";
import type { ModuleTerm } from "@/lib/db/schema";
import { type ScaffoldMode } from "@/lib/modules";

type Props = {
  mode: ScaffoldMode;
  english: string;
  hindi?: string | null;
  terms?: ModuleTerm[];
};

export function ConceptRenderer({ mode, english, hindi, terms = [] }: Props) {
  if (mode === "dual-pane") return <DualPane english={english} hindi={hindi} />;
  if (mode === "tooltip") return <TooltipConcept english={english} terms={terms} />;
  return <EnglishOnly english={english} terms={terms} />;
}

function DualPane({ english, hindi }: { english: string; hindi?: string | null }) {
  return (
    <article className="grid md:grid-cols-2 gap-4">
      <section
        lang="hi"
        className="rounded-xl border border-[var(--hi-border)] bg-[var(--hi-bg)] p-5"
        aria-label="Hindi explanation"
      >
        <h3 className="text-xs uppercase tracking-wide text-amber-900 mb-2">हिंदी / Hindi</h3>
        <p className="whitespace-pre-line leading-relaxed">{hindi || "[Hindi translation pending setup]"}</p>
      </section>
      <section
        lang="en"
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
        aria-label="English explanation"
      >
        <h3 className="text-xs uppercase tracking-wide text-slate-500 mb-2">English</h3>
        <p className="whitespace-pre-line leading-relaxed">{english}</p>
      </section>
    </article>
  );
}

function TooltipConcept({ english, terms }: { english: string; terms: ModuleTerm[] }) {
  return (
    <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <p className="leading-relaxed whitespace-pre-line">{highlightTerms(english, terms)}</p>
      {terms.length > 0 ? (
        <p className="mt-4 text-xs text-slate-500">Tip: hover or tap highlighted terms for a quick reference.</p>
      ) : null}
    </article>
  );
}

function EnglishOnly({ english, terms }: { english: string; terms: ModuleTerm[] }) {
  return (
    <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <p className="leading-relaxed whitespace-pre-line">{highlightTerms(english, terms, false)}</p>
    </article>
  );
}

function highlightTerms(text: string, terms: ModuleTerm[], showHindi = true) {
  if (!terms.length) return text;
  const sortedTerms = [...terms].sort((a, b) => b.term.length - a.term.length);
  const pattern = new RegExp(`\\b(${sortedTerms.map((t) => escapeRegex(t.term)).join("|")})\\b`, "gi");
  const parts = text.split(pattern);
  return parts.map((part, i) => {
    const match = sortedTerms.find((t) => t.term.toLowerCase() === part.toLowerCase());
    if (!match) return <span key={i}>{part}</span>;
    return <TermTooltip key={i} term={match} showHindi={showHindi} />;
  });
}

function TermTooltip({ term, showHindi }: { term: ModuleTerm; showHindi: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onBlur={() => setOpen(false)}
        className="font-semibold underline decoration-dotted decoration-[var(--primary)] underline-offset-2"
      >
        {term.term}
      </button>
      {open ? (
        <span
          role="tooltip"
          className="absolute left-0 top-full mt-1 z-10 w-64 rounded-md border border-[var(--border)] bg-white p-2 text-xs shadow-md"
        >
          <strong className="block">{term.definition_en}</strong>
          {showHindi && term.definition_hi ? (
            <span lang="hi" className="block mt-1 text-amber-900">
              {term.definition_hi}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
