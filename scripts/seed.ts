import "dotenv/config";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { db } from "../lib/db/client";
import { modules, questions, scenarios, type ModuleTerm, type ScenarioStage } from "../lib/db/schema";
import { MODULE_TITLES } from "../lib/modules";

const ROOT = process.cwd();
const CONTENT_DIR = join(ROOT, "content");

type SeedJson = {
  modules?: { number: number; description_en: string; terms?: ModuleTerm[] }[];
  questions?: {
    module: number | string;
    type?: "mcq" | "tf";
    body: string;
    options: string[];
    correct_answer: string;
    explanation_en: string;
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
      const [body, optsRaw, correct, expl, moduleRaw] = parts;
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
      title: "Radio Dispatch — End-of-Shift Lock-Up",
      content: {
        scene:
          "End of shift. The building must be secured. You are Unit 5 on overnight patrol. Control will radio you. Press the mic and respond as Unit 5.",
        facts: {
          unit: "Unit 5",
          time: "23:00",
          date: "April 24, 2026",
          location: "Main commercial building — exterior and interior",
          role: "Overnight security guard, lock-up duty",
        },
        stageAudio: {
          "stage-1": "radio-stage-1.mp3",
          "stage-2": "radio-stage-2.mp3",
          "stage-4": "radio-stage-4.mp3",
        },
      },
      stages: [
        {
          id: "stage-1",
          prompt:
            "Control transmits:\n\"Unit 5, this is Control. Please proceed with full building lock-up. Ensure all entry and exit points are secured and report any irregularities. Over.\"\n\nKey the mic and respond as Unit 5. Acknowledge the call and confirm you are beginning the lock-up.",
          expectations: [
            "Acknowledge Control with your unit ID (e.g., \"Control, Unit 5 received\")",
            "Confirm you are beginning the lock-up procedure",
            "State you will check doors, windows, and restricted access points",
            "Use proper radio etiquette and end with \"Over\"",
          ],
          escalationOnInsufficient:
            "Control: \"Unit 5, your last transmission was unclear. Please re-acknowledge and confirm you are beginning the lock-up. Over.\"",
        },
        {
          id: "stage-2",
          prompt:
            "Control transmits:\n\"Copy that, Unit 5. Be advised — report immediately if you observe any signs of forced entry, suspicious activity, or property damage. Safety is your priority. Over.\"\n\nRespond to Control's safety reminder.",
          expectations: [
            "Acknowledge the instruction (\"Understood, Control\")",
            "Confirm you will observe, secure, and report",
            "Maintain a calm, professional radio tone",
            "End the transmission with \"Over\"",
          ],
        },
        {
          id: "stage-3",
          prompt:
            "Scene update — during your patrol:\nYou reach the west side emergency exit. The door appears to have been forced open and there are broken glass fragments near a window adjacent to the door.\n\nReport your observation to Control. Be specific about location and what you see.",
          expectations: [
            "Identify yourself and call Control",
            "State location specifically: west side emergency exit",
            "Describe the damage clearly: door appears forced open",
            "Report the broken glass near the adjacent window",
            "Maintain a calm, factual tone — no speculation",
          ],
          escalationOnInsufficient:
            "Control: \"Unit 5, please clarify — what exactly are you observing and where? Provide a clear location and description. Over.\"",
        },
        {
          id: "stage-4",
          prompt:
            "Control transmits:\n\"Unit 5, do not enter the area if you suspect a break-in. Maintain a safe distance and preserve the scene. Contact police immediately and provide full details. Over.\"\n\nAcknowledge Control's directive and confirm your next actions.",
          expectations: [
            "Acknowledge Control's instruction",
            "Confirm you will not enter and will preserve the scene",
            "Confirm you will secure the perimeter",
            "Confirm you will contact police now",
            "End the transmission with \"Over\"",
          ],
        },
      ],
      transcript:
        "Control: Unit 5, this is Control. Please proceed with full building lock-up. Ensure all entry and exit points are secured and report any irregularities. Over.\n\nUnit 5: Control, Unit 5 received. Beginning lock-up procedure now. I will check all doors, windows, and restricted access points. Over.\n\nControl: Copy that, Unit 5. Be advised — report immediately if you observe any signs of forced entry, suspicious activity, or property damage. Safety is your priority. Over.\n\nUnit 5: Understood, Control. I will observe, secure, and report any suspicious findings. Over.\n\n(During patrol)\n\nUnit 5: Control, Unit 5. I have reached the west side emergency exit. I am observing damage to the door — appears to be forced open. There are also broken glass fragments near a window adjacent to the door. Over.\n\nControl: Unit 5, do not enter the area if you suspect a break-in. Maintain a safe distance and preserve the scene. Contact police immediately and provide full details. Over.\n\nUnit 5: Control, understood. I will secure the perimeter and contact police now. Over.",
    },
    {
      slug: "witness-store-robbery",
      type: "visual",
      title: "Witness Incident — Store Robbery",
      content: {
        scene:
          "You are on the retail floor as a licensed security guard. While monitoring shoppers you observe a customer conceal merchandise and walk past every point of sale without paying.",
        opening_speech:
          "I never saw them stop at a till — they walked right past the registers and out the doors with the item under their jacket.",
        facts: {
          time: "20:14",
          date: "April 24, 2026",
          location: "Retail floor, Unit 142",
          subject_description:
            "Adult male, dark hooded sweatshirt, concealed merchandise under clothing, exited via main entrance",
          witness:
            "Store associate at till 3 confirms the item was not purchased",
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
