"use client";

import { useState } from "react";
import type { ModuleTerm } from "@/lib/db/schema";

type Props = {
  english: string;
  terms?: ModuleTerm[];
};

export function ConceptRenderer({ english, terms = [] }: Props) {
  return (
    <article className="panel">
      <p className="leading-relaxed whitespace-pre-line m-0">{highlightTerms(english, terms)}</p>
      {terms.length > 0 ? (
        <p className="mt-4 text-sm text-[var(--muted-text)] m-0">
          Tip: hover or tap highlighted terms for a quick reference.
        </p>
      ) : null}
    </article>
  );
}

function highlightTerms(text: string, terms: ModuleTerm[]) {
  if (!terms.length) return text;
  const sortedTerms = [...terms].sort((a, b) => b.term.length - a.term.length);
  const pattern = new RegExp(`\\b(${sortedTerms.map((t) => escapeRegex(t.term)).join("|")})\\b`, "gi");
  const parts = text.split(pattern);
  return parts.map((part, i) => {
    const match = sortedTerms.find((t) => t.term.toLowerCase() === part.toLowerCase());
    if (!match) return <span key={i}>{part}</span>;
    return <TermTooltip key={i} term={match} />;
  });
}

function TermTooltip({ term }: { term: ModuleTerm }) {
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
        className="font-bold text-[var(--link)] underline decoration-dotted underline-offset-2"
      >
        {term.term}
      </button>
      {open ? (
        <span
          role="tooltip"
          className="absolute left-0 top-full mt-1 z-10 w-64 border border-[var(--border)] bg-white p-3 text-sm shadow-md"
        >
          <strong className="block text-[var(--foreground)]">{term.definition_en}</strong>
        </span>
      ) : null}
    </span>
  );
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
