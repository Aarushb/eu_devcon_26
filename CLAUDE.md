# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# GuardReady — Contributor Guide

For humans and AI agents working on this codebase. Read this first.

## Mission

Help Alberta security guard students pass the ABST exam, with built-in language scaffolding for ESL learners. Built in 24h for the AWS DevCon hackathon (Edmonton Unlimited).

## Stack

- **Next.js 16.2** (App Router, Turbopack) + **React 19.2** + **TypeScript**
- **Tailwind v4** — CSS-first; theme tokens live in `app/globals.css` under `@theme inline`. There is no `tailwind.config.ts`.
- **Drizzle ORM 0.45** + **PostgreSQL 16** (Docker locally, RDS in prod)
- **AWS SDK v3** — Bedrock (Claude Haiku 4.5), Transcribe, Translate, S3
- Cookie-based session in middleware (`proxy.ts` — Next 16 renamed `middleware.ts` → `proxy.ts`); no auth

## Commands

```bash
npm run dev            # web only — assumes db is up
npm run dev:all        # docker compose up + next dev together
npm run db:up          # start postgres in docker
npm run db:down        # stop postgres
npm run db:push        # apply Drizzle schema
npm run db:seed        # seed modules + questions + scenarios from content/
npm run db:studio      # Drizzle Studio
npm run lint
npm run build
npm start              # production server (after build)
```

Offline AWS pipelines (run after `.env.local` has real creds):

```bash
npm run translate:hindi      # writes scripts/output/hindi.json via Translate
npm run seed:translations    # idempotent: pushes hindi.json into modules
npm run audio:generate       # prints Polly CLI commands (does NOT call Polly)
```

## Layout

```
app/
  page.tsx               landing + language picker + dashboard
  modules/[n]/           module learning (concept + 10 questions)
  scenarios/radio/       Scenario A — radio dispatch + classification MCQs
  scenarios/witness/     Scenario B — witness incident + AI-graded response (voice or text)
  report/                incident report editor with autosave + AI rubric grading
  report/[id]/summary/   printable final artifact
  api/                   route handlers (session, progress, evaluate/*, transcribe)
components/              pure UI, semantic + accessible
lib/
  db/                    schema + client
  prompts/               server-only system prompts for Bedrock
  bedrock.ts             evaluateScenarioResponse, evaluateReport
  transcribe.ts          S3 upload → StartTranscriptionJob → poll → fetch
  session.ts             cookie helpers, fluency math
  modules.ts             canonical module titles + scaffold mode mapping
scripts/                 seed.ts (TS) + translate-hindi.js + seed-translations.js + generate-audio.js
content/                 hand-curated seed content (seed.json or questions.txt — see content/README.md)
public/static/           audio/video/images for scenarios — placeholders if missing
proxy.ts                 cookie middleware (Next 16 renamed `middleware.ts` → `proxy.ts`; export must be named `proxy`)
```

## Conventions

- **Server components fetch from the DB directly** via `lib/db/client`. Mark pages `export const dynamic = "force-dynamic"` whenever they read session or DB.
- **AI prompts are server-only.** Never import `lib/prompts/*` from a `"use client"` component.
- **Bedrock returns JSON, UI parses fields.** Never render freeform model output.
- **Cookies are set in `proxy.ts`**, not in pages. Server components can't `cookies().set()` in Next 16.
- **A11y is per-component, not a polish phase.** Every interactive control: `<label>`, focus-visible ring, `aria-live` where state changes, keyboard operable.
- **Hindi support is scoped.** Only `modules.description_en` is translated. Questions, AI feedback, navigation stay in English.
- **Voice flow:** `VoiceRecorder` → `POST /api/transcribe` (raw audio body, MIME via `content-type` header) → S3 upload → `StartTranscriptionJob` → poll up to 90s → render in a "We heard:" block and copy into the textarea for editing.

## Bedrock model ID gotcha

Claude Haiku 4.5 is **inference-profile only** in us-west-2. Use `us.anthropic.claude-haiku-4-5-20251001-v1:0` (or `global.…`). The bare `anthropic.claude-haiku-4-5-20251001` returns `ValidationException`.

## Don't commit

- `.env.local` (gitignored — has real AWS creds)
- `refs/` (the official PDF + hackathon brief)
- `scripts/output/*` (Translate output)
- `node_modules/`, `.next/`, `next-env.d.ts`

## Editing checklist

Before pushing:

```bash
npm run lint     # 0 problems
npx tsc --noEmit # 0 errors
npm run build    # all routes compile
```

## AWS is required to run

`lib/bedrock.ts` and `lib/transcribe.ts` always call AWS. There is no mock fallback. If `.env.local` is missing valid creds, the evaluation and transcribe routes return 500. To develop offline you would need to reintroduce a mock branch in those two files.
