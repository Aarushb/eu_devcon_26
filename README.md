# GuardReady

ABST exam prep for Alberta security guard students, with built-in language scaffolding for ESL learners. Built for the AWS DevCon hackathon (Edmonton Unlimited).

Helps students master the 7 ABST modules, practice radio dispatch comprehension, respond to witness scenarios, and write legally defensible incident reports — graded the way an examiner would grade them.

## What's distinctive

- **Language scaffolding**: dual-pane EN+HI in modules 1–2 → on-demand tooltips in 3–4 → English-only in 5–7. Visualised by the "English Fluency Progress" bar.
- **AI-graded scenarios** (Amazon Bedrock, Claude Haiku 4.5): structured-JSON rubric output, branching escalation when responses are insufficient.
- **Voice → text** witness response via Amazon Transcribe (S3 upload → async job → "We heard:" confirmation).
- **Printable incident report** with inline rubric annotations.
- WCAG 2.1 AA from component one.

## Stack

Next.js 16.2 (App Router, Turbopack) · React 19.2 · Tailwind v4 · Drizzle ORM · PostgreSQL 16 · AWS SDK v3 (Bedrock / Transcribe / Translate / S3).

## Quick start

```bash
cp .env.example .env.local       # fill in AWS_* values
npm install
npm run db:up                    # postgres on :5432 via Docker
npm run db:push                  # apply schema
npm run db:seed                  # seeds 7 modules + 2 scenarios + placeholder questions
npm run dev                      # http://localhost:3000
```

Drop seed content into `content/seed.json` (or `content/questions.txt`) and re-run `npm run db:seed` — see `content/README.md` for the schema.

## Bedrock model ID gotcha

Claude Haiku 4.5 is **inference-profile only**. Use `us.anthropic.claude-haiku-4-5-20251001-v1:0` (or `global.…`) — the bare `anthropic.claude-haiku-4-5-20251001` returns `ValidationException`.

## More

See [`AGENTS.md`](./AGENTS.md) for the full contributor guide: layout, conventions, command cheat sheet, and the don't-commit list.
