"use client";

import { useEffect, useRef, useState } from "react";

type Selection = { text: string; rect: DOMRect; context?: string };

export function DefineOnSelect() {
  // Floating "Define" button shown after a selection.
  const [pending, setPending] = useState<Selection | null>(null);

  // Modal state.
  const [active, setActive] = useState<Selection | null>(null);
  const [definition, setDefinition] = useState<string | null>(null);
  const [definitionErr, setDefinitionErr] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageErr, setImageErr] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Selection listener — show floating button when a selection lands inside <main>.
  useEffect(() => {
    function onSelectionChange() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setPending(null);
        return;
      }
      const text = sel.toString().trim();
      if (!text || text.length > 200 || text.length < 2) {
        setPending(null);
        return;
      }
      const range = sel.getRangeAt(0);
      const main = document.getElementById("main");
      if (!main || !main.contains(range.commonAncestorContainer)) {
        setPending(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      setPending({ text, rect, context: contextSentence(range) });
    }
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, []);

  // Esc closes the modal.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") closeModal();
    }
    if (active) {
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
  }, [active]);

  function openModalFor(s: Selection) {
    setPending(null);
    setActive(s);
    setDefinition(null);
    setDefinitionErr(null);
    setImageUrl(null);
    setImageErr(null);

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    // 1. Get definition + AI-crafted image prompt from Haiku.
    // 2. Pass that image prompt to Stable Diffusion.
    void runDefine(s, ctrl);
  }

  async function runDefine(s: Selection, ctrl: AbortController) {
    let imagePrompt: string | undefined;

    try {
      const r = await fetch("/api/define", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ word: s.text, context: s.context }),
        signal: ctrl.signal,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error ?? "define failed");
      setDefinition(data.definition ?? "");
      imagePrompt = data.imagePrompt;
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setDefinitionErr((err as Error).message);
      // If text failed, image also has nothing to base its scene on. Bail.
      setImageErr("skipped");
      return;
    }

    try {
      const r = await fetch("/api/define/image", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          word: s.text,
          prompt: imagePrompt,
          context: s.context,
        }),
        signal: ctrl.signal,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data?.error ?? "image failed");
      setImageUrl(data.imageDataUrl ?? null);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setImageErr((err as Error).message);
    }
  }

  function closeModal() {
    abortRef.current?.abort();
    setActive(null);
  }

  return (
    <>
      {pending && !active ? (
        <button
          type="button"
          onMouseDown={(e) => {
            // Prevent the button click from clearing the selection before we read it.
            e.preventDefault();
          }}
          onClick={() => openModalFor(pending)}
          style={{
            position: "fixed",
            top: pending.rect.bottom + 6,
            left: pending.rect.left,
            zIndex: 50,
          }}
          className="btn-primary !text-xs !px-3 !py-1.5 shadow-md"
        >
          <InfoIcon /> Explain &ldquo;{truncate(pending.text, 24)}&rdquo;
        </button>
      ) : null}

      {active ? (
        <>
          {/* Transparent click-catcher to dismiss when clicking outside the drawer */}
          <div
            className="fixed inset-0 z-[55]"
            onMouseDown={closeModal}
            aria-hidden
          />
          <aside
            role="dialog"
            aria-labelledby="define-title"
            className="fixed top-0 right-0 bottom-0 z-[60] w-full sm:w-[420px] bg-[var(--surface)] border-l-4 border-[var(--primary)] overflow-y-auto"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-[var(--border)]">
              <div>
                <p className="text-xs font-mono uppercase tracking-[0.16em] text-[var(--muted-text)] m-0 mb-1">
                  Plain-English explanation
                </p>
                <h2 id="define-title" className="!text-2xl !mt-0 !mb-0">
                  {active.text}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="text-2xl leading-none px-2 -mt-1 text-[var(--muted-text)] hover:text-[var(--foreground)]"
              >
                ×
              </button>
            </header>

            <div className="px-6 py-5 space-y-5">
              <div className="bg-[var(--surface-muted)] border border-[var(--border)] aspect-square w-full grid place-items-center overflow-hidden">
                {imageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={imageUrl}
                    alt={`Illustration for ${active.text}`}
                    className="w-full h-full object-contain"
                  />
                ) : imageErr ? (
                  <p className="text-xs text-[var(--muted-text)] p-4 text-center m-0">
                    Couldn&apos;t draw a picture. {imageErr}
                  </p>
                ) : (
                  <span className="flex items-center gap-2 text-sm text-[var(--muted-text)]">
                    <Spinner />
                    Drawing a picture…
                  </span>
                )}
              </div>

              <section>
                <h3 className="!text-xs !mt-0 !mb-2 font-bold uppercase tracking-wide text-[var(--muted-text)]">
                  Meaning
                </h3>
                {definition ? (
                  <p className="m-0 text-base leading-relaxed">{definition}</p>
                ) : definitionErr ? (
                  <p className="m-0 text-sm text-[var(--error)]">
                    Couldn&apos;t explain. {definitionErr}
                  </p>
                ) : (
                  <p className="m-0 text-sm text-[var(--muted-text)] flex items-center gap-2">
                    <Spinner /> Writing a simple explanation…
                  </p>
                )}
              </section>
            </div>
          </aside>
        </>
      ) : null}
    </>
  );
}

function contextSentence(range: Range): string | undefined {
  const node = range.commonAncestorContainer;
  const text =
    node.nodeType === Node.TEXT_NODE ? node.textContent ?? "" : node.textContent ?? "";
  if (!text) return undefined;
  // Find the surrounding sentence.
  const offset = range.startOffset;
  const before = text.slice(0, offset);
  const after = text.slice(offset);
  const startMatch = before.match(/[.!?\n]([^.!?\n]*)$/);
  const endMatch = after.match(/^([^.!?\n]*[.!?\n])/);
  const start = startMatch ? before.length - startMatch[1].length : 0;
  const end = offset + (endMatch ? endMatch[1].length : after.length);
  const sentence = text.slice(start, end).trim();
  return sentence.length > 600 ? sentence.slice(0, 600) : sentence;
}

function truncate(s: string, n: number): string {
  return s.length <= n ? s : s.slice(0, n - 1) + "…";
}

function InfoIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="7" cy="7" r="5.5" />
      <path d="M7 6v3.5" strokeLinecap="round" />
      <circle cx="7" cy="4.2" r="0.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden
      className="animate-spin text-[var(--primary)]"
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.25" />
      <path d="M14 8a6 6 0 0 1-6 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
