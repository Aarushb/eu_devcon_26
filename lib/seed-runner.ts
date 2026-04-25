import "server-only";
import { db } from "./db/client";
import {
  modules,
  questions,
  scenarios,
  type ModuleTerm,
  type ScenarioStage,
} from "./db/schema";
import { MODULE_TITLES } from "./modules";
import seedJson from "../content/seed.json";

type SeedScenario = {
  slug: string;
  type: "radio" | "visual" | "report";
  title: string;
  content: Record<string, unknown>;
  stages?: ScenarioStage[];
  audio_file?: string;
  image_file?: string;
  video_file?: string;
  transcript?: string;
};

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
  scenarios?: SeedScenario[];
};

function parseModuleNumber(raw: string | number): number | null {
  const m = String(raw).match(/(\d+)/);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  return n >= 1 && n <= 7 ? n : null;
}

export type SeedResult = {
  modules: number;
  questions: number;
  scenarios: number;
};

export async function runSeed(): Promise<SeedResult> {
  const seed = seedJson as SeedJson;

  await db.delete(questions);
  await db.delete(scenarios);
  await db.delete(modules);

  const moduleRows = await db
    .insert(modules)
    .values(
      Object.entries(MODULE_TITLES).map(([numStr, title]) => {
        const number = Number.parseInt(numStr, 10);
        const override = seed.modules?.find((m) => m.number === number);
        return {
          number,
          title,
          descriptionEn:
            override?.description_en ??
            `Module ${number}: ${title}.`,
          terms: override?.terms ?? [],
        };
      }),
    )
    .returning();

  const moduleByNumber = new Map(moduleRows.map((m) => [m.number, m.id]));

  const seedQuestions = seed.questions ?? [];
  let questionCount = 0;
  if (seedQuestions.length > 0) {
    const grouped = new Map<number, typeof seedQuestions>();
    for (const q of seedQuestions) {
      const num =
        typeof q.module === "number"
          ? q.module
          : parseModuleNumber(String(q.module)) ?? 0;
      if (!moduleByNumber.has(num)) continue;
      const list = grouped.get(num) ?? [];
      list.push(q);
      grouped.set(num, list);
    }
    for (const [num, list] of grouped.entries()) {
      const moduleId = moduleByNumber.get(num)!;
      await db.insert(questions).values(
        list.map((q, i) => ({
          moduleId,
          type:
            q.type ??
            (q.options.length === 2 &&
            q.options.every((o) => /^(true|false)$/i.test(o))
              ? "tf"
              : "mcq"),
          body: q.body,
          options: q.options,
          correctAnswer: q.correct_answer,
          explanationEn: q.explanation_en,
          orderIndex: i,
        })),
      );
      questionCount += list.length;
    }
  }

  const seedScenarios: SeedScenario[] = seed.scenarios ?? defaultScenarios();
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

  return {
    modules: moduleRows.length,
    questions: questionCount,
    scenarios: seedScenarios.length,
  };
}

function defaultScenarios(): SeedScenario[] {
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
            'Control transmits:\n"Unit 5, this is Control. Please proceed with full building lock-up. Ensure all entry and exit points are secured and report any irregularities. Over."\n\nKey the mic and respond as Unit 5. Acknowledge the call and confirm you are beginning the lock-up.',
          expectations: [
            'Acknowledge Control with your unit ID (e.g., "Control, Unit 5 received")',
            "Confirm you are beginning the lock-up procedure",
            "State you will check doors, windows, and restricted access points",
            'Use proper radio etiquette and end with "Over"',
          ],
          escalationOnInsufficient:
            'Control: "Unit 5, your last transmission was unclear. Please re-acknowledge and confirm you are beginning the lock-up. Over."',
        },
        {
          id: "stage-2",
          prompt:
            'Control transmits:\n"Copy that, Unit 5. Be advised — report immediately if you observe any signs of forced entry, suspicious activity, or property damage. Safety is your priority. Over."\n\nRespond to Control\'s safety reminder.',
          expectations: [
            'Acknowledge the instruction ("Understood, Control")',
            "Confirm you will observe, secure, and report",
            "Maintain a calm, professional radio tone",
            'End the transmission with "Over"',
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
            'Control: "Unit 5, please clarify — what exactly are you observing and where? Provide a clear location and description. Over."',
        },
        {
          id: "stage-4",
          prompt:
            'Control transmits:\n"Unit 5, do not enter the area if you suspect a break-in. Maintain a safe distance and preserve the scene. Contact police immediately and provide full details. Over."\n\nAcknowledge Control\'s directive and confirm your next actions.',
          expectations: [
            "Acknowledge Control's instruction",
            "Confirm you will not enter and will preserve the scene",
            "Confirm you will secure the perimeter",
            "Confirm you will contact police now",
            'End the transmission with "Over"',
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
            "Adult female, dark hooded sweatshirt, concealed merchandise under clothing, exited via main entrance",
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
