import { pgTable, uuid, integer, text, jsonb, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const modules = pgTable("modules", {
  id: uuid("id").primaryKey().defaultRandom(),
  number: integer("number").notNull().unique(),
  title: text("title").notNull(),
  descriptionEn: text("description_en").notNull(),
  descriptionHi: text("description_hi"),
  terms: jsonb("terms").$type<ModuleTerm[]>().default(sql`'[]'::jsonb`),
});

export type ModuleTerm = {
  term: string;
  definition_en: string;
  definition_hi?: string;
};

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    moduleId: uuid("module_id").notNull().references(() => modules.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    body: text("body").notNull(),
    options: jsonb("options").$type<string[]>().notNull(),
    correctAnswer: text("correct_answer").notNull(),
    explanationEn: text("explanation_en").notNull(),
    languageNote: text("language_note"),
    orderIndex: integer("order_index").notNull().default(0),
  },
  (t) => [index("questions_module_idx").on(t.moduleId)],
);

export const scenarios = pgTable("scenarios", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  content: jsonb("content").$type<Record<string, unknown>>().notNull(),
  stages: jsonb("stages").$type<ScenarioStage[]>().notNull().default(sql`'[]'::jsonb`),
  audioFile: text("audio_file"),
  imageFile: text("image_file"),
  videoFile: text("video_file"),
  transcript: text("transcript"),
});

export type ScenarioStage = {
  id: string;
  prompt: string;
  expectations: string[];
  escalationOnInsufficient?: string;
};

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  language: text("language").notNull().default("en"),
  moduleProgress: jsonb("module_progress").$type<Record<string, ModuleProgress>>().notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ModuleProgress = {
  answered: number;
  correct: number;
  completed: boolean;
};

export const reportSubmissions = pgTable(
  "report_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
    scenarioId: uuid("scenario_id").references(() => scenarios.id, { onDelete: "set null" }),
    content: text("content").notNull(),
    feedback: jsonb("feedback").$type<Record<string, unknown>>(),
    score: integer("score"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    isFinal: boolean("is_final").notNull().default(false),
  },
  (t) => [
    index("report_session_idx").on(t.sessionId),
    index("report_scenario_idx").on(t.scenarioId),
  ],
);
