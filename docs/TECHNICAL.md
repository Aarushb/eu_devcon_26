# GuardReady — Technical Brief for Teammates

A practical reference so anyone on the team can walk a judge or developer through what we built and why. Read top-to-bottom once; refer to specific sections during demos.

---

## 1. The product in one paragraph

GuardReady is an exam prep tool for Alberta Basic Security Training (ABST) students, built in 24 hours and **awarded 1st place at the AWS DevCon hackathon (Edmonton Unlimited, 2026)**. It teaches the seven ABST modules, drills students on radio dispatch and witness scenarios that real guards encounter, has them write a legally defensible incident report, and grades open-ended work the way an examiner would. Its differentiator is **AI-graded performance** (not just multiple-choice) plus an **ESL accessibility layer**: any student can select any word on the site to get a plain-English explanation and an AI-generated illustration.

---

## 2. Architecture at a glance

```
Student browser
      │  https
      ▼
  CloudFront (HTTPS edge, caching disabled, all-viewer policy)
      │  http
      ▼
  Application Load Balancer (us-west-2)
      │
      ▼
  ECS Fargate task (linux/arm64)
   └─ Next.js 16 standalone server
        │
        ├──► RDS PostgreSQL 16 (private VPC)
        │
        ├──► Bedrock Runtime (us-west-2)
        │     ├─ Claude Haiku 4.5 — grades scenarios + reports + writes simple definitions
        │     └─ Stability SD 3.5 Large — generates ESL illustrations
        │
        └──► Transcribe Streaming (us-west-2) — voice answers → text
```

Image of an actual data flow on a single user action is in §6.

---

## 3. AWS services we actually use

For each one: what it does for us, where it lives in the code, why we chose it.

### Amazon Bedrock (Claude Haiku 4.5)

- **What it does:** Grades open-ended student work against structured rubrics and writes plain-English explanations of any word on demand.
- **Where in code:** `lib/bedrock.ts`, `app/api/evaluate/scenario/route.ts`, `app/api/evaluate/report/route.ts`, `app/api/define/route.ts`.
- **Model ID:** `us.anthropic.claude-haiku-4-5-20251001-v1:0` (inference-profile prefix is required — bare `anthropic.claude-haiku-4-5-20251001` returns `ValidationException`).
- **Pattern:** A single-call, JSON-output prompt. Each prompt has a system message that defines the rubric and asks for JSON; we parse the response with `parseJsonish` (tolerant of pre/post chatter).
- **Why Haiku:** Cheapest Claude tier with 1M context, sub-2-second latency, fluent enough to hit a rubric. We don't need Sonnet's reasoning depth for "did the student say 'Over'?"

### Amazon Bedrock (Stability AI Stable Diffusion 3.5 Large)

- **What it does:** Generates a pictogram-style illustration of any word the student selects, so ESL learners can see what the word means.
- **Where in code:** `app/api/define/image/route.ts`.
- **Model ID:** `stability.sd3-5-large-v1:0`.
- **Why this model:** It's the highest-quality text-to-image model our account has access to. Titan Image Generator v2 and Nova Canvas are both `LEGACY` — the AWS workshop role can list them but not invoke them. Stable Image Ultra and Core are also active; we picked SD 3.5 Large for prompt adherence (it follows specific scene descriptions better than Ultra).
- **Pattern:** Haiku writes a visual scene description as part of `/api/define`; the client passes that description to `/api/define/image`; SD 3.5 Large returns a base64 PNG which we wrap in a `data:image/png;base64,…` URL.

### Amazon Transcribe Streaming

- **What it does:** Converts the student's voice answer (in radio scenarios and the witness AI-graded response) to text in real time.
- **Where in code:** `lib/transcribe.ts`, `app/api/transcribe/route.ts`, `components/VoiceRecorder.tsx`, `public/pcm-worklet.js`.
- **Why streaming over batch:** Batch jobs (`StartTranscriptionJob`) take 8–15 seconds even for two-second clips because of S3 upload + job queueing. Streaming returns a transcript in 1–2 seconds. We rebuilt the recorder to capture 16 kHz mono 16-bit PCM via an `AudioWorklet`, strip the WAV header server-side, and stream the bytes directly to Transcribe.
- **IAM gotcha:** `transcribe:StartStreamTranscription` is a separate action from `transcribe:StartTranscriptionJob`. We had to add it to the task role (it was missing originally and prod failed with `AccessDeniedException` until we patched it).

### Amazon Polly (offline, build-time)

- **What it does:** Pre-generates the scenario narration MP3s — Control transmissions, witness scenario stage narrations.
- **Where in code:** `scripts/generate-audio.js` (run via `npm run audio:generate`).
- **Why:** Real radio voice-acting would have taken hours we didn't have. Polly's `Matthew` neural voice sounds like a dispatch officer; the MP3s are committed to `public/static/audio/` so the runtime never needs to call Polly.

### Amazon ECS on Fargate (linux/arm64)

- **What it does:** Runs the production Next.js server.
- **Where in code:** `Dockerfile`, `scripts/deploy.sh`.
- **Why arm64:** Cheaper Fargate pricing on Graviton processors; the Node.js runtime works identically.
- **Image build:** `docker buildx build --platform linux/arm64` with a registry-side buildx cache (`--cache-to type=registry,ref=…:buildcache`). Repeat builds are ~30 seconds; cold builds are ~2 minutes.
- **Rollout:** `aws ecs update-service --force-new-deployment` rolls a new task. We use `aws ecs wait services-stable` to know the new task is healthy before we send traffic to it (during rollover the ALB returns 503 briefly while the old task drains).

### Application Load Balancer

- **What it does:** Listens on port 80, forwards to the ECS task on port 3000.
- **Why:** Standard ECS pattern; gives us a stable hostname for ECS service discovery and target health checks.
- **Caveat:** Plain HTTP. The browser's `navigator.mediaDevices.getUserMedia` (mic permission) only exposes itself in a secure context, so the ALB URL alone can't be used for the voice features. That's why we put CloudFront in front.

### Amazon CloudFront

- **What it does:** Provides HTTPS in front of the HTTP-only ALB so the mic API works.
- **Where in code:** `scripts/cloudfront-setup.sh` provisions it.
- **Configuration:** `redirect-to-https`, **caching disabled** (the app is mostly dynamic), `AllViewer` origin request policy (forwards every header, cookie, and query string to the ALB). The default `*.cloudfront.net` certificate is free and saves us from registering a domain + ACM certificate.
- **Distribution:** `https://d1rhurrqry7su1.cloudfront.net`.

### Amazon RDS for PostgreSQL 16

- **What it does:** Stores modules, questions, scenarios, sessions (cookie-keyed), and report submissions.
- **Where in code:** `lib/db/schema.ts`, `lib/db/client.ts`.
- **Network:** Private VPC subnet — only the ECS tasks can reach it. This is the reason we couldn't seed it from a laptop.
- **Connection:** `DATABASE_URL` is in AWS Secrets Manager, attached to the task definition as a `secrets` entry. Drizzle ORM connects through `postgres.js`.

### AWS Secrets Manager

- **What it does:** Stores the production `DATABASE_URL`.
- **Where:** Task definition's `containerDefinitions[0].secrets`.
- **Why not env vars:** Secret rotation, audit trail, and the AWS workshop policy explicitly recommends Secrets Manager.

### Amazon ECR

- **What it does:** Hosts the Docker image for ECS to pull.
- **Where:** `034362030163.dkr.ecr.us-west-2.amazonaws.com/guardready:latest`.
- **Cache layer:** A separate `:buildcache` tag holds the buildx layers so subsequent builds skip everything that didn't change.

### Amazon S3

- **What it does:** Holds audio uploads for the (now retired) batch transcription path. Currently unused at runtime — the streaming pipeline doesn't need S3 — but the bucket is retained because the IAM policy still allows it.
- **Bucket:** `test-034362030163-us-west-2-an/test/*`.

### IAM (task role)

- `guardready-TaskRole-5zhkPVTyH7rG` — inline policy `GuardReadyRuntimeAccess`.
- Allows: `bedrock:InvokeModel*`, `transcribe:Start{Transcription,StreamTranscription}Job`, `transcribe:GetTranscriptionJob`, scoped `s3:Get/PutObject`.

---

## 4. Non-AWS stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 16.2** (App Router, Turbopack) | Server Components let us read from RDS directly (no separate API for data fetching), API Routes give us serverless endpoints for evaluation, Turbopack is fast in dev. |
| UI | **React 19.2 + TypeScript** | Standard. |
| Styling | **Tailwind v4** with CSS-first theme tokens in `app/globals.css` (no `tailwind.config.ts`) | Matches the canada.ca-inspired design system (warm palette, sharp 2 px corners, navy primary, signature red, no shadows or animations on UI chrome). |
| ORM | **Drizzle 0.45** | Lightweight, TypeScript-first, no N+1 quirks. |
| DB | **PostgreSQL 16** (Docker locally, RDS in prod) | JSONB lets us store flexible content (scenario stages, question options) without schema migrations. |
| Audio capture | **AudioWorklet + raw 16 kHz PCM WAV** (no MediaRecorder) | Transcribe Streaming wants raw PCM; capturing it directly is more reliable than converting from `audio/webm` or `audio/mp4`. |
| Auth | None — cookie-based session in `proxy.ts` (Next 16 renamed `middleware.ts` → `proxy.ts`) | Hackathon scope. The cookie identifies a session row in `sessions` for progress tracking. |

---

## 5. Repo layout (what lives where)

```
app/
  page.tsx                      Dashboard with module cards + progress ring
  modules/[n]/                  Module learning page (concept + 10 questions)
  scenarios/radio/              Radio dispatch scenario (voice → AI grading)
  scenarios/witness/            4-stage citizen's-arrest video scenario
  report/                       Incident report editor + summary
  api/
    define/route.ts             Haiku — plain-English definition + image prompt
    define/image/route.ts       SD 3.5 Large — pictogram illustration
    evaluate/scenario/route.ts  Haiku — radio reply rubric grading
    evaluate/report/route.ts    Haiku — full report rubric grading
    transcribe/route.ts         Transcribe Streaming
    progress/route.ts           Save module progress
    admin/seed/route.ts         Token-gated content reseed (in-VPC)
    health/route.ts             ECS health check

components/
  DefineOnSelect.tsx            Selection-aware drawer that calls /api/define + /api/define/image
  VoiceRecorder.tsx             AudioWorklet PCM capture + /api/transcribe call
  RadioPlayer.tsx               Dispatch audio + transcript reveal
  ConceptRenderer.tsx           Module description renderer (plain text, ESL handles glossary)
  ConceptRenderer / ProgressRing / BreadcrumbHome / etc.

lib/
  db/
    schema.ts                   Drizzle schema (modules, questions, scenarios, sessions, reports)
    client.ts                   postgres.js + Drizzle singleton
  bedrock.ts                    evaluateScenarioResponse, evaluateReport
  prompts/                      Server-only Haiku system prompts (scenario, report)
  transcribe.ts                 Streaming Transcribe wrapper
  seed-runner.ts                runSeed() — used by both scripts/seed.ts and the admin endpoint
  modules.ts                    Canonical module titles
  session.ts                    Cookie helpers + module progress persistence

scripts/
  seed.ts                       Local seed CLI (calls runSeed against DATABASE_URL)
  generate-audio.js             Polly TTS pipeline (writes mp3s into public/static/audio/)
  deploy.sh                     Build → push → roll → optional --seed
  cloudfront-setup.sh           One-shot CF distribution provisioning

content/
  seed.json                     Curated modules + 45 ABST questions

public/
  pcm-worklet.js                AudioWorklet processor (captures 16 kHz PCM)
  static/audio/                 Polly-generated narration MP3s
  static/video/                 Witness scenario clips (witness-clip-1..4.mp4)
  static/images/                Logos, icons

proxy.ts                        Cookie middleware (sets a session cookie on first request)
Dockerfile                      Multi-stage standalone build
```

---

## 6. End-to-end walk-throughs (judge Q&A material)

### 6.1 Witness scenario — citizen's arrest, 4 stages

**Code path:** `app/scenarios/witness/page.tsx` → `app/scenarios/witness/WitnessScenario.tsx`.

What happens:

1. The page reads the scenario from RDS (`slug = 'witness-store-robbery'`) via Server Component.
2. The client component holds a hard-coded `STAGES` array with four `{ narration, video, choice, followUp? }` entries. We chose hard-coded over DB-driven because the per-stage question content was iterated rapidly during the hackathon and the DB schema would have been overkill.
3. Phase machine: `briefing → narration → clip → question → review → (fillblank → fillblank-review)? → next stage → … → complete`.
4. Each stage's narration MP3 (`witness-stage-N.mp3`, generated by Polly) auto-plays over a frozen first-frame of that stage's video. When narration ends, the video starts. When the video ends, a question card slides up over the bottom of the frozen final frame.
5. The MCQ is graded client-side (correct ID is hard-coded). After stage 1, a fill-in-the-blank asks for the section number (494). Accepted answers are matched case-insensitively.
6. The final stage transitions to a completion screen with a checklist of competencies and a CTA to write the incident report.

**Why no Bedrock here:** Multiple-choice questions are deterministic. There's nothing for an LLM to add.

### 6.2 Radio dispatch — voice → AI grading

**Code path:** `app/scenarios/radio/page.tsx` → `RadioDispatchScenario.tsx` → `components/VoiceRecorder.tsx` → `app/api/transcribe/route.ts` → `app/api/evaluate/scenario/route.ts`.

1. The page reads the radio scenario from RDS.
2. User clicks "Connect to Control" — Control's first transmission appears in the channel log with its Polly-generated MP3 set to autoplay (allowed because the user just clicked "Connect").
3. User clicks "Record" in `VoiceRecorder`. We call `getUserMedia({ audio: true, sampleRate: 16000 })`, attach an `AudioWorkletNode` whose processor (`/pcm-worklet.js`) downsamples to 16 kHz mono and posts `Int16Array` chunks back to the main thread.
4. On stop, we accumulate the samples, build a 44-byte WAV header in front of them, and `POST` the WAV `ArrayBuffer` to `/api/transcribe` with `content-type: audio/wav`.
5. `lib/transcribe.ts` strips the WAV header (so we have raw PCM), chunks it into 8 KB pieces, and streams them to `StartStreamTranscriptionCommand` with `MediaEncoding: "pcm"` and `MediaSampleRateHertz: 16000`. We aggregate the non-partial fragments and return the transcript.
6. The transcript is shown to the user and pre-filled into a textarea. They can edit it before sending.
7. On "Send transmission," we `POST /api/evaluate/scenario` with `{ stagePrompt, expectations, studentResponse }`. The route calls `evaluateScenarioResponse` in `lib/bedrock.ts` which sends the `SCENARIO_SYSTEM_PROMPT` (defined in `lib/prompts/scenario.ts`) plus a user message and gets back JSON: `{ sufficient, score, asked_clarifying, identified_role, professional_tone, summary, strengths[], improvements[] }`.
8. If `sufficient`, we advance to the next stage. If not, we push Control's `escalationOnInsufficient` line back into the channel log so the student can try again on the same stage.

### 6.3 Incident report — autosave + AI rubric

**Code path:** `app/report/page.tsx` → `app/report/ReportEditor.tsx` → `app/api/evaluate/report/route.ts` → `app/report/[id]/summary/page.tsx`.

1. Editor autosaves the narrative to `report_submissions` (Drizzle row) every few seconds. Word count + last-saved timestamp shown.
2. On "Submit for grading," we POST the narrative + scenario context to `/api/evaluate/report`.
3. Haiku grades it against four rubric criteria — completeness, language objectivity, legal accuracy, professional clarity — and returns a `ReportFeedback` JSON object that includes per-paragraph annotations.
4. The summary page renders a `RubricBar` showing pass/fail per criterion, an overall score, and an `AnnotatedReport` that highlights the original paragraphs with hover-able feedback bubbles.
5. There's a print stylesheet that hides nav and shows the cleaned report — the printed PDF is what the student submits.

### 6.4 Define-on-select — ESL accessibility layer

**Code path:** `components/DefineOnSelect.tsx` (mounted globally in `app/layout.tsx`) → `app/api/define/route.ts` → `app/api/define/image/route.ts`.

1. A global `selectionchange` listener watches for non-empty selections inside the `<main>` element.
2. When a selection lands, a small "Explain '<word>'" floating button appears anchored below the selection (using `getBoundingClientRect` to position).
3. Clicking opens the right-edge drawer (`<aside>` with `border-l-4 border-[var(--primary)]` to match the gov design system — feels like a UI extension, not a modal).
4. Two requests are chained:
   - `POST /api/define` → Haiku returns `{ definition, imagePrompt }` as JSON. The system prompt asks for an ESL-friendly 1–2 sentence explanation **plus** a concrete visual scene description for an image model.
   - `POST /api/define/image` → SD 3.5 Large generates a base64 PNG using the `imagePrompt` Haiku just wrote.
5. Why chain instead of parallel: the visual prompt Haiku writes is dramatically more useful than naïvely captioning the word ("a security guard placing handcuffs on a person who concealed merchandise" vs. just "arrest"). We accept the ~2 s text + ~5–8 s image latency to get an image that actually explains the meaning.

### 6.5 Module learning + practice questions

**Code path:** `app/modules/[n]/page.tsx` → `components/ConceptRenderer.tsx` + `QuestionList.tsx` → `app/api/progress/route.ts`.

1. Page reads module + 10 questions from RDS.
2. `ConceptRenderer` renders the description as a plain paragraph (we used to highlight curated terms but switched to the global Define-on-Select instead — any word, not just our curated list).
3. `QuestionList` is interactive: each question, on submit, calls `/api/progress` to update `sessions.moduleProgress[moduleNumber]` (`{ answered, correct, completed, lastTouchedAt }`).
4. The dashboard reads `sessions.moduleProgress` to show overall completion and the "Last studied" card.

---

## 7. Deployment + content management

### One-shot deploy

```bash
./scripts/deploy.sh                # build + push + roll, no DB change
./scripts/deploy.sh --seed         # ...then refresh prod content via /api/admin/seed
./scripts/deploy.sh --seed-only    # skip build; only reseed prod
./scripts/deploy.sh --no-build     # roll the existing image
```

What `--seed` actually does:

1. Resolves the existing `SEED_TOKEN` from the task definition env (or generates a new one and registers a new task-def revision + force-rolls so the container picks it up).
2. Reads the ALB DNS name from the service's load-balancer attachment.
3. `curl`s `POST http://<alb>/api/admin/seed` with `Authorization: Bearer $SEED_TOKEN`.
4. The container is inside the VPC and can reach RDS, so the seed runs server-side.

This pattern was necessary because RDS is in a private subnet — the laptop `tsx scripts/seed.ts` path failed with `ECONNREFUSED` against the private IP `172.31.30.117`. Rather than provisioning a bastion or VPN, we shipped the seed runner as a token-gated endpoint that the container itself executes.

### CloudFront

```bash
./scripts/cloudfront-setup.sh
```

Idempotent-ish: creates a new CloudFront distribution pointed at the ALB. Caching is disabled, all viewer headers are forwarded, and `redirect-to-https` is enabled. Distribution takes ~5–10 minutes to fully deploy globally; partial edges serve 200s within ~1 minute.

### Local development

```bash
cp .env.example .env.local       # AWS_*, DATABASE_URL
npm install
npm run db:up                    # postgres on :55432 via Docker
npm run db:push                  # apply Drizzle schema
npm run db:seed                  # seed modules + questions + scenarios
npm run dev:all                  # docker pg + next dev
```

The Postgres container maps host port **55432** → container 5432 to avoid colliding with a system Postgres on 5432.

---

## 8. Anticipated judge questions (and how to answer)

**"Why Haiku 4.5 instead of Sonnet?"**
Latency and cost. Grading whether a security guard's reply contains a unit ID and ends with "Over" doesn't need Sonnet's reasoning. Haiku gives us sub-2-second JSON output at a fraction of the price; we'd only escalate to Sonnet if the rubric became multi-step.

**"How do you prevent the model from hallucinating the rubric?"**
Each route uses a system prompt that locks the JSON shape (in `lib/prompts/`). We parse with a tolerant `parseJsonish` that grabs the substring between the first `{` and last `}`. If the parse fails, the route returns a 500 — we never fabricate scores.

**"Why streaming Transcribe instead of batch?"**
Batch is 8–15 seconds even for trivial clips because of S3 upload + job orchestration. Streaming is 1–2 seconds for short clips because it consumes audio as it arrives. For a hackathon demo with a live mic, that delta is the difference between "magical" and "is it broken?"

**"Why Stable Diffusion 3.5 Large for the ESL pictures?"**
It's the highest-quality text-to-image model our workshop AWS account has active access to. Titan Image Generator and Nova Canvas are both `LEGACY` for our account. SD 3.5 Large also has the best prompt adherence in the Stability lineup — important because Haiku writes a specific scene description ("a security guard placing handcuffs on a person") rather than just a noun.

**"Why CloudFront when the ALB is right there?"**
Browsers gate `navigator.mediaDevices` (the mic API) on a secure context — HTTPS or localhost. The ALB serves plain HTTP. To put HTTPS on the ALB directly we'd need a custom domain + ACM certificate; CloudFront gives us a free `*.cloudfront.net` HTTPS endpoint and proxies through to the HTTP ALB origin. It also gives us a single point to enable WAF later.

**"Is there auth?"**
No real auth — it's a hackathon. We have a cookie-keyed session (set in `proxy.ts`) that ties module progress to a browser. The admin seed endpoint is token-gated via `SEED_TOKEN` in the task definition.

**"How big is the image payload?"**
~1.7 MB PNG, ~2.3 MB base64-over-the-wire. Fine for an on-demand modal, would be a bottleneck at scale. We'd downsample server-side or cache by `(word, definition)` if this product ever shipped.

**"What happens if Bedrock is down?"**
The route returns a 500. The UI shows a graceful "Couldn't grade" / "Couldn't draw a picture" message. There's no fallback — Bedrock is the product.

**"Why arm64 ECS?"**
Graviton Fargate is cheaper than x86 at identical Node.js runtime performance. Our buildx is multi-arch-aware — switching back to x86 is a one-line change.

---

## 9. Things we skipped (be honest about scope)

- No real authentication (cookie session only).
- No CDN caching of HTML — CloudFront is currently a pure HTTPS proxy with `CachingDisabled`. With a real domain we'd cache static assets on the CDN and only proxy dynamic routes.
- No tests. Manual verification only.
- The `terms` JSONB column on `modules` exists in the schema but is empty — we removed curated terms when the global Define-on-Select went live.
- The `s3:GetObject/PutObject` IAM allow is unused at runtime now that Transcribe is streaming. Left in case we want batch transcription back.

---

## 10. Demo script (5 minutes)

1. Open the dashboard: 7 modules, progress ring, "Continue with module 1" CTA.
2. Open Module 1: short two-paragraph description, 10 questions. **Demo the Define-on-Select** — drag-select the word "deportment", click "Explain", show the drawer with the AI-written definition + AI-generated illustration arriving. This is the headline ESL feature.
3. Open the **Witness scenario**: walk through stage 1 only. Show the narration overlay, the video clip, the MCQ baked into the bottom of the frame, the Section 494 fill-in-the-blank.
4. Open the **Radio scenario**: connect, record one transmission ("Control, Unit 5 received…"), show the streaming transcription appearing in ~2 s, hit Send, show Haiku's per-criterion feedback in the channel log.
5. Click "Write the incident report," type a paragraph, submit, show the rubric bars + paragraph-level annotations on the summary page.
6. (Optional) Open the AWS console — show the ECS service, CloudFront distribution, Bedrock model invocation logs.

Total runtime: ~5 minutes. Always demo Define-on-Select and the witness scenario; the rest is bonus.
