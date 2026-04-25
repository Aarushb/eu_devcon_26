import "dotenv/config";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { db } from "../lib/db/client";
import { modules, questions, scenarios, type ModuleTerm, type ScenarioStage } from "../lib/db/schema";
import { MODULE_TITLES, PLACEHOLDER_HI } from "../lib/modules";

const ROOT = process.cwd();
const CONTENT_DIR = join(ROOT, "content");

type SeedJson = {
  modules?: { number: number; description_en: string; description_hi?: string; terms?: ModuleTerm[] }[];
  questions?: {
    module: number | string;
    type?: "mcq" | "tf";
    body: string;
    options: string[];
    correct_answer: string;
    explanation_en: string;
    language_note?: string;
  }[];
  scenarios?: {
    slug: string;
    type: "radio" | "visual" | "report";
    title: string;
    content: Record<string, unknown>;
    stages?: ScenarioStage[];
    audio_file?: string;
    image_file?: string;
    video_file?: string;
    transcript?: string;
  }[];
};

function loadSeedJson(): SeedJson | null {
  const p = join(CONTENT_DIR, "seed.json");
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8"));
}

function loadQuestionsTxt(): SeedJson["questions"] | null {
  const p = join(CONTENT_DIR, "questions.txt");
  if (!existsSync(p)) return null;
  const lines = readFileSync(p, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#"));
  return lines
    .map((line) => {
      const parts = line.split("|").map((s) => s.trim());
      if (parts.length < 5) return null;
      const [body, optsRaw, correct, expl, moduleRaw, languageNote] = parts;
      const options = optsRaw.split("~").map((s) => s.trim());
      const isTf = options.length === 2 && options.every((o) => /^(true|false)$/i.test(o));
      const moduleNum = parseModuleNumber(moduleRaw);
      if (!moduleNum) return null;
      return {
        module: moduleNum,
        type: isTf ? "tf" : "mcq",
        body,
        options,
        correct_answer: correct,
        explanation_en: expl,
        language_note: languageNote || undefined,
      } as NonNullable<SeedJson["questions"]>[number];
    })
    .filter((q): q is NonNullable<SeedJson["questions"]>[number] => q !== null);
}

function parseModuleNumber(raw: string): number | null {
  const m = raw.match(/(\d+)/);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  return n >= 1 && n <= 7 ? n : null;
}

async function main(): Promise<void> {
  console.log("→ Resetting content tables…");
  await db.delete(questions);
  await db.delete(scenarios);
  await db.delete(modules);

  const seed = loadSeedJson();
  const seedQuestions = seed?.questions ?? loadQuestionsTxt() ?? [];

  console.log("→ Inserting modules…");
  const moduleRows = await db
    .insert(modules)
    .values(
      Object.entries(MODULE_TITLES).map(([numStr, title]) => {
        const number = Number.parseInt(numStr, 10);
        const override = seed?.modules?.find((m) => m.number === number);
        return {
          number,
          title,
          descriptionEn:
            override?.description_en ??
            `[Placeholder] Module ${number}: ${title}. Add real concept text via content/seed.json.`,
          descriptionHi: override?.description_hi ?? PLACEHOLDER_HI,
          terms: override?.terms ?? [],
        };
      }),
    )
    .returning();

  console.log(`  inserted ${moduleRows.length} modules`);

  const moduleByNumber = new Map(moduleRows.map((m) => [m.number, m.id]));

  console.log("→ Inserting questions…");
  if (seedQuestions.length === 0) {
    console.log("  (no content/seed.json or content/questions.txt — inserting placeholders)");
    const placeholders = moduleRows.map((m) => ({
      moduleId: m.id,
      type: "mcq",
      body: `[Placeholder question] Replace via content/seed.json — ${m.title}`,
      options: ["Option A", "Option B", "Option C", "Option D"],
      correctAnswer: "Option A",
      explanationEn: "This is a placeholder explanation. Add real ABST content.",
      languageNote: null,
      orderIndex: 0,
    }));
    await db.insert(questions).values(placeholders);
    console.log(`  inserted ${placeholders.length} placeholder questions`);
  } else {
    const grouped = new Map<number, typeof seedQuestions>();
    for (const q of seedQuestions) {
      const num = typeof q.module === "number" ? q.module : parseModuleNumber(String(q.module)) ?? 0;
      if (!moduleByNumber.has(num)) continue;
      const list = grouped.get(num) ?? [];
      list.push(q);
      grouped.set(num, list);
    }
    let count = 0;
    for (const [num, list] of grouped.entries()) {
      const moduleId = moduleByNumber.get(num)!;
      await db.insert(questions).values(
        list.map((q, i) => ({
          moduleId,
          type: q.type ?? (q.options.length === 2 && q.options.every((o) => /^(true|false)$/i.test(o)) ? "tf" : "mcq"),
          body: q.body,
          options: q.options,
          correctAnswer: q.correct_answer,
          explanationEn: q.explanation_en,
          languageNote: q.language_note ?? null,
          orderIndex: i,
        })),
      );
      count += list.length;
    }
    console.log(`  inserted ${count} questions across ${grouped.size} modules`);
  }

  console.log("→ Inserting scenarios…");
  const seedScenarios = seed?.scenarios ?? defaultScenarios();
  await db.insert(scenarios).values(
    seedScenarios.map((s) => ({
      slug: s.slug,
      type: s.type,
      title: s.title,
      content: s.content,
      stages: s.stages ?? [],
      audioFile: s.audio_file ?? null,
      imageFile: s.image_file ?? null,
      videoFile: s.video_file ?? null,
      transcript: s.transcript ?? null,
    })),
  );
  console.log(`  inserted ${seedScenarios.length} scenarios`);

  console.log("✓ Seed complete.");
  process.exit(0);
}

function defaultScenarios(): NonNullable<SeedJson["scenarios"]> {
  return [
    {
      slug: "radio-trespass-call",
      type: "radio",
      title: "Radio Dispatch — After-Hours Trespass Call",
      content: {
        narrative:
          "[PLACEHOLDER] You receive a radio call from your control room about a possible after-hours trespass at the loading dock. Drop a real audio clip into /public/static/audio and update audio_file to play it.",
        questions: [
          {
            id: "q1",
            body: "What type of incident is this?",
            options: [
              "Criminal Code matter",
              "Trespass to Property Act matter",
              "Internal Security matter",
              "Medical Emergency",
            ],
            correct: "Trespass to Property Act matter",
            explanation:
              "After-hours presence on private property without authorization is a Trespass to Property Act matter unless it escalates.",
          },
          {
            id: "q2",
            body: "What is your immediate required action?",
            options: [
              "Confront the person directly",
              "Approach with a partner, identify yourself, and ask them to leave",
              "Call 911 immediately",
              "Lock all exits",
            ],
            correct: "Approach with a partner, identify yourself, and ask them to leave",
            explanation:
              "ABST guidance: approach with a partner, identify yourself as a security professional, and clearly request they leave the property.",
          },
        ],
      },
      transcript:
        "[PLACEHOLDER TRANSCRIPT] Control to Patrol Two — we're getting a call from the back of the building, possible person at the loading dock after hours. Can you check it out?",
    },
    {
      slug: "witness-store-robbery",
      type: "visual",
      title: "Witness Incident — Store Robbery",
      content: {
        scene:
          "[PLACEHOLDER] A store owner runs up to you in the mall hallway and says someone just robbed their store.",
        opening_speech:
          "Someone just robbed my store! They ran out the back about two minutes ago — I think they had a knife. What do I do?",
        facts: {
          time: "20:14",
          date: "April 24, 2026",
          location: "Mall corridor outside Unit 142",
          subject_description:
            "Adult male, dark hooded sweatshirt, fled westbound through service corridor",
          witness:
            "Mr. R. Singh, owner of Unit 142, present and willing to provide a full statement",
        },
      },
      stages: [
        {
          id: "stage-1",
          prompt:
            "The store owner is in front of you. Respond to them — what do you say and what do you do first?",
          expectations: [
            "Ask clarifying questions: what was taken, suspect description, direction of travel, weapon",
            "Communicate calmly and professionally",
            "Identify role: secure the scene, witness, call 911 — this is a Criminal Code matter",
          ],
          escalationOnInsufficient:
            "The witness is now panicking and another bystander has started filming. The suspect may still be nearby.",
        },
        {
          id: "stage-2",
          prompt:
            "The witness is panicking. A bystander is filming. The suspect may still be nearby. Respond.",
          expectations: [
            "Reassure the witness while maintaining control",
            "Direct the bystander politely; do not attempt to seize the phone",
            "Confirm 911 has been called; secure the scene without pursuing the suspect",
          ],
        },
      ],
    },
  ];
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
