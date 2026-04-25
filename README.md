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

Prereqs: Node 20+ (run `nvm use` to match `.nvmrc`), Docker Desktop running (the engine must be up before `db:up`), AWS creds with Bedrock + Transcribe + Translate + S3 access.

The Postgres container maps host port **55432** → container 5432, so it won't collide with a native Postgres install on 5432. Update your `DATABASE_URL` if you change this.

```bash
cp .env.example .env.local       # fill in AWS_* values
npm install
npm run db:up                    # postgres on :55432 via Docker
npm run db:push                  # apply schema
npm run db:seed                  # seeds 7 modules + 2 scenarios + placeholder questions
npm run dev:all                  # docker postgres + next dev → http://localhost:3000
```

`npm run dev:all` brings up the database container and the Next dev server in one command. Use `npm run dev` instead if Postgres is already running and you only want the web server.

Drop seed content into `content/seed.json` (or `content/questions.txt`) and re-run `npm run db:seed` — see `content/README.md` for the schema.

**AWS is required.** `lib/bedrock.ts` and `lib/transcribe.ts` always call AWS — there is no mock fallback. Without valid creds, the evaluation and transcribe routes return 500.

## Running it again later

Postgres data persists in the `pgdata` Docker volume, so after a reboot you only need:

```bash
npm run db:up    # ensure Docker Desktop is running first
npm run dev
```

Stop the database with `npm run db:down` when you're done (optional — quitting Docker Desktop also stops it).

If the database ever ends up in a half-initialized state (e.g. role errors, missing tables you can't explain), nuke and rebuild it:

```bash
npm run db:reset    # destroys the volume, re-pushes schema, re-seeds
```

## Offline AWS pipelines

```bash
npm run translate:hindi      # Translate → scripts/output/hindi.json
npm run seed:translations    # idempotent: pushes hindi.json into modules
npm run audio:generate       # prints Polly CLI commands (does NOT call Polly)
```

## Bedrock model ID gotcha

Claude Haiku 4.5 is **inference-profile only**. Use `us.anthropic.claude-haiku-4-5-20251001-v1:0` (or `global.…`) — the bare `anthropic.claude-haiku-4-5-20251001` returns `ValidationException`.

## More

See [`AGENTS.md`](./AGENTS.md) for the full contributor guide: layout, conventions, command cheat sheet, and the don't-commit list.
