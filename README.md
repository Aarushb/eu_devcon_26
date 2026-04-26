# GuardReady

**🏆 1st place — AWS DevCon Hackathon (Edmonton Unlimited, 2026).**

ABST exam prep for Alberta security guard students.

Helps students master the 7 ABST modules, practice radio dispatch comprehension, respond to witness scenarios, and write legally defensible incident reports — graded the way an examiner would grade them.

## What's distinctive

- **AI-graded open-ended work** (Amazon Bedrock, Claude Haiku 4.5): structured-JSON rubric output for radio responses and incident-report narratives, with branching escalation when answers are insufficient.
- **Real-time voice → text** via Amazon Transcribe Streaming — 16 kHz PCM captured by an `AudioWorklet`, streamed straight to AWS, transcripts returned in 1–2 s instead of the 8–15 s a batch job takes.
- **Polly-narrated witness scenario** — four-stage citizen's-arrest flow with video clips, narration overlays, MCQs and a Section 494 fill-in-the-blank.
- **Printable incident report** with inline rubric annotations.
- **Live on AWS** — ECS on Fargate behind CloudFront for HTTPS (mic APIs require a secure context), RDS Postgres in a private VPC, content reseeded via a token-gated admin endpoint.
- WCAG 2.1 AA from component one.

## Stack

Next.js 16.2 (App Router, Turbopack) · React 19.2 · Tailwind v4 · Drizzle ORM · PostgreSQL 16 (RDS) · AWS SDK v3 (Bedrock / Transcribe Streaming / Polly / S3) · ECS Fargate · CloudFront · ECR · ALB · Secrets Manager.

## Quick start

Prereqs: Node 20+ (run `nvm use` to match `.nvmrc`), Docker Desktop running (the engine must be up before `db:up`), AWS creds with Bedrock + Transcribe + S3 access.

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
npm run audio:generate       # synthesizes scenario narration mp3s via Polly
                             # writes to public/static/audio/
```

## Deploying

Production runs on ECS Fargate (linux/arm64) behind CloudFront. The deploy script handles build → push → roll, and optionally re-seeds prod content via the admin endpoint:

```bash
./scripts/deploy.sh                # build + push + roll
./scripts/deploy.sh --seed         # ...then refresh prod content via /api/admin/seed
./scripts/deploy.sh --seed-only    # skip build/push/roll, just reseed prod
./scripts/deploy.sh --no-build     # roll the existing image
```

The seed endpoint is token-gated. The script reads the existing `SEED_TOKEN` from the task definition (or registers a new revision with one if missing), then `curl`s the admin endpoint via the ALB. Prod RDS is in a private VPC — laptops can't reach it directly.

To put HTTPS in front of the ALB (required for `navigator.mediaDevices.getUserMedia`):

```bash
./scripts/cloudfront-setup.sh      # one-shot: creates a CloudFront distribution
```

## Bedrock model ID gotcha

Claude Haiku 4.5 is **inference-profile only**. Use `us.anthropic.claude-haiku-4-5-20251001-v1:0` (or `global.…`) — the bare `anthropic.claude-haiku-4-5-20251001` returns `ValidationException`.

## More

See [`AGENTS.md`](./AGENTS.md) for the full contributor guide: layout, conventions, command cheat sheet, and the don't-commit list.
