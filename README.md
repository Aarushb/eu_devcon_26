# GuardReady

1st place, AWS DevCon Hackathon (Edmonton Unlimited, 2026).

---

## The Problem

Alberta requires anyone working as a security guard to complete the 40-hour Alberta Basic Security Training program and pass a provincial licensing exam at 80% or higher. The exam includes multiple choice, true/false, and written answer questions in English. The course material exists only in English. Beyond the exam, the Security Services and Investigators Act (SA 2008, c S-4.7) mandates that all security service workers meet CLB Level 5 English fluency before they can be licensed;  there is no path to a licence that does not go through English.

The security industry in Alberta draws heavily from new immigrant communities. Many students taking this exam are educated professionals in their home countries using security work as a bridging job while navigating Canadian credential recognition. The barrier is not intelligence; rather unfamiliarity with Canadian legal English — specific acts, specific frameworks, and professional communication patterns that appear nowhere in daily life until you are standing in front of someone on a patrol.

Study tools typically respond to this with similar approaches: more ways to re-read the same PDF, particularly with the emergence and upsurge of LLMs. Practice MCQ banks, flashcard sites, RAG chatbots. None of them simulate the job itself, and none of them account for the fact that people learn differently : some through reading, some through listening, some through seeing a situation play out.

---

## What We Built

GuardReady is an exam prep platform that covers both what the exam tests and what the job actually demands. Students work through all 7 ABST modules with practice questions, then practice real scenarios (radio dispatch calls, witness interactions, and incident report writing) graded the way an examiner would grade them.

The platform is built around the idea that language acquisition and knowledge retention both improve when content is delivered across multiple mediums. Every feature reflects that: audio, visual, written, and spoken input all have a place here.

---

## Features

### Module Learning

- All 7 ABST modules with structured question sets and detailed answer explanations
- 10 questions per module mixing MCQ and true/false
- Correct answers show the explanation; wrong answers reveal the correct answer, the reasoning, and a language note where a term has no easy equivalent outside Canadian legal context
- Contextual glossary throughout the entire platform; click any legal term or phrase on any page to get a plain English definition alongside an AI-generated image representing the concept, inline without leaving where you are

### Visual and Multimodal Learning

The core argument of this platform is that reading the manual harder is not the solution. GuardReady delivers the same content through different channels so that comprehension builds through multiple points of contact rather than repetition of a single format.

- Audio narration situates students inside real scenarios before they are asked to respond to them
- AI-generated images accompany glossary definitions so abstract legal concepts have a concrete visual anchor
- Video-based scenarios let students observe a situation unfold before making a decision, which closer mirrors how guards actually encounter incidents in the field
- Written, spoken, and multiple-choice responses are all supported depending on the scenario type, matching the range of formats the actual exam uses

### Radio Dispatch Scenario

- A Polly-narrated audio clip simulates a real radio dispatch call
- Student responds by voice; audio captured at 16 kHz via an AudioWorklet and streamed to Amazon Transcribe, transcript returned in 1–2 seconds
- Claude Haiku on Bedrock grades the response against a structured rubric and returns annotated feedback
- Full voice loop: voice in, graded feedback out

### Witness Scenario

- A video plays of a citizen reporting an incident on scene
- Student works through a four-stage citizen's arrest situation grounded in Section 494 of the Criminal Code
- Each stage has MCQs and a fill-in-the-blank, with narration overlays via Polly guiding the scenario

### Incident Report

- Student is presented with a scenario fact summary and writes a formal incident report
- Haiku grades it for completeness, objectivity, legal accuracy, and professional language
- Rubric annotations render inline against the student's own text: not a score at the top, but feedback paragraph by paragraph
- Finished report is printable

### Exam Generator

- Pulls from the full question database to assemble a timed practice exam
- Mirrors the format and topic weighting of the actual ABST provincial test

---

## How It's Different

The ABST exam tests whether you memorised a manual. It does not test whether you can respond to a panicked witness, understand a radio call under pressure, or write a report that holds up legally. With regards to the theory itself, it is less a matter of chunking the data and querying LLM chatbots, and more about making material accessible across different methods of information intake (auditory, visual, written , and spoken ) so that understanding builds rather than recitation does.

---

## Tech Stack

### Frontend

- Next.js 16.2 with App Router and Turbopack
- React 19.2, TypeScript strict throughout
- Tailwind v4 with CSS-first theming, Canada.ca-inspired design system
- Web Audio API and AudioWorklet for 16 kHz PCM microphone capture
- React Server Components for direct database reads without API round trips
- WCAG 2.1 AA from the first component

### Backend

- Next.js Route Handlers on the Node.js runtime
- Cookie-based session middleware for progress tracking across modules
- Drizzle ORM 0.45 with Drizzle Kit for schema migrations
- Token-gated `/api/admin/seed` endpoint for reseeding production content without direct database access

### AI and Voice

- Amazon Bedrock running Claude Haiku 4.5 (`us.anthropic.claude-haiku-4-5-20251001-v1:0`): scenario response grading and incident report rubric scoring, always returning structured JSON
- Amazon Transcribe Streaming: real-time speech to text, 1–2 s latency, replaces batch transcription which runs 8–15 s
- Amazon Polly, Neural Matthew voice: pre-generates all scenario narration MP3s at build time, written to `public/static/audio/`

> Claude Haiku 4.5 is inference-profile only. The bare model ID `anthropic.claude-haiku-4-5-20251001` returns a `ValidationException`. Use `us.anthropic.claude-haiku-4-5-20251001-v1:0`.

### Data and Infrastructure

- PostgreSQL 16 on Amazon RDS, private VPC subnet
- Content seeded via a JSON pipeline (`content/seed.json` → `lib/seed-runner.ts`)
- ECS Fargate (linux/arm64) behind an Application Load Balancer
- CloudFront for HTTPS enforcement required by browsers before granting microphone access
- ECR with registry-side buildx cache
- Secrets Manager for `DATABASE_URL` and credentials
- IAM task role scoped to only the services the application uses
- S3 for static asset staging

---

## Running Locally

Prerequisites: Node 20+ (`nvm use` matches `.nvmrc`), Docker Desktop running before `db:up`, AWS credentials with Bedrock, Transcribe, and S3 access.

There is no mock fallback for AWS services. Without valid credentials, evaluation and transcription routes return 500.

Postgres maps to host port 55432 to avoid colliding with a native install on 5432.

```bash
cp .env.example .env.local
npm install
npm run db:up        # postgres on :55432 via Docker
npm run db:push      # apply schema
npm run db:seed      # seeds 7 modules, 2 scenarios, placeholder questions
npm run dev:all      # postgres + Next dev server → localhost:3000
```

Use `npm run dev` instead of `dev:all` if Postgres is already running.

Seed content lives in `content/seed.json` — see `content/README.md` for the expected shape. Re-run `npm run db:seed` after any changes.

Postgres data persists in the `pgdata` Docker volume. After a reboot:

```bash
npm run db:up
npm run dev
```

Stop the container with `npm run db:down` when done.

If the database ends up in a broken state:

```bash
npm run db:reset    # destroys volume, re-pushes schema, re-seeds
```

To pre-generate scenario audio:

```bash
npm run audio:generate    # writes MP3s to public/static/audio/ via Polly
```

---

## Deploying

```bash
./scripts/deploy.sh                # build, push, roll
./scripts/deploy.sh --seed         # same, then reseed prod content
./scripts/deploy.sh --seed-only    # reseed only, skip build/push/roll
./scripts/deploy.sh --no-build     # roll the existing image
```

The script reads `SEED_TOKEN` from the task definition and hits the admin endpoint through the ALB. Prod RDS is in a private VPC and is not reachable from a laptop.

To provision CloudFront in front of the ALB (run once):

```bash
./scripts/cloudfront-setup.sh
```