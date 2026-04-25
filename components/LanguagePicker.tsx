"use client";

import { useState } from "react";

type Language = "en" | "hi";

export function LanguagePicker({ initialLanguage = "en" }: { initialLanguage?: Language }) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [pending, setPending] = useState(false);

  async function choose(lang: Language) {
    if (lang === language) return;
    setPending(true);
    await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ language: lang }),
    });
    setLanguage(lang);
    setPending(false);
  }

  return (
    <section className="panel" aria-labelledby="lang-picker-heading">
      <h2 id="lang-picker-heading" className="!text-lg !mt-0 !mb-1">
        Support language
      </h2>
      <p className="text-sm text-[var(--muted-text)] m-0">
        The exam is in English. Hindi support fades as you advance.
      </p>
      <div
        role="radiogroup"
        aria-labelledby="lang-picker-heading"
        className="mt-4 flex flex-wrap gap-2"
      >
        {(["en", "hi"] as const).map((opt) => {
          const active = language === opt;
          return (
            <button
              key={opt}
              role="radio"
              aria-checked={active}
              disabled={pending}
              onClick={() => choose(opt)}
              className={active ? "btn-primary" : "btn-default"}
            >
              {opt === "en" ? "English" : "हिंदी (Hindi)"}
            </button>
          );
        })}
      </div>
    </section>
  );
}
