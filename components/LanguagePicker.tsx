"use client";

import { useEffect, useState } from "react";

export function LanguagePicker() {
  const [language, setLanguage] = useState<"en" | "hi" | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    fetch("/api/session")
      .then((r) => r.json())
      .then((s: { language: "en" | "hi" }) => setLanguage(s.language))
      .catch(() => setLanguage("en"));
  }, []);

  async function choose(lang: "en" | "hi") {
    setPending(true);
    await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ language: lang }),
    });
    setLanguage(lang);
    setPending(false);
  }

  if (language === null) {
    return <div aria-live="polite" className="text-sm text-slate-500">Loading…</div>;
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-sm font-medium mb-2">Preferred language for support material</p>
      <p className="text-xs text-slate-600 mb-3">
        The exam is in English. Hindi support helps you bridge concepts in early modules and is gradually
        removed as you progress.
      </p>
      <div role="radiogroup" aria-label="Preferred language" className="flex gap-2">
        {(["en", "hi"] as const).map((opt) => {
          const active = language === opt;
          return (
            <button
              key={opt}
              role="radio"
              aria-checked={active}
              disabled={pending}
              onClick={() => choose(opt)}
              className={`px-4 py-2 rounded-md border text-sm font-medium transition ${
                active
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]"
                  : "bg-white border-[var(--border)] hover:bg-slate-50"
              }`}
            >
              {opt === "en" ? "English" : "हिंदी (Hindi)"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
