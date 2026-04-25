import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "./db/client";
import { sessions, type ModuleProgress } from "./db/schema";

const COOKIE = "gr_session";

export type SessionRow = typeof sessions.$inferSelect;

// The session id cookie is set by middleware.ts so it is guaranteed to exist on
// any request that reaches a server component or route handler. Here we
// upsert the matching row and return it.
export async function getOrCreateSession(): Promise<SessionRow> {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) {
    // Should be unreachable thanks to middleware, but if a caller bypasses it
    // (e.g. a build-time render), insert a new row without setting a cookie.
    const [row] = await db.insert(sessions).values({}).returning();
    return row;
  }

  const [existing] = await db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
  if (existing) return existing;

  const [row] = await db.insert(sessions).values({ id }).returning();
  return row;
}

export async function getSession(): Promise<SessionRow | null> {
  const jar = await cookies();
  const id = jar.get(COOKIE)?.value;
  if (!id) return null;
  const [row] = await db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
  return row ?? null;
}

export async function setSessionLanguage(language: "en" | "hi"): Promise<void> {
  const session = await getOrCreateSession();
  await db.update(sessions).set({ language }).where(eq(sessions.id, session.id));
}

export async function updateModuleProgress(
  moduleNumber: number,
  patch: Partial<ModuleProgress>,
): Promise<void> {
  const session = await getOrCreateSession();
  const current = session.moduleProgress ?? {};
  const key = String(moduleNumber);
  const base: ModuleProgress = current[key] ?? { answered: 0, correct: 0, completed: false };
  const next: Record<string, ModuleProgress> = {
    ...current,
    [key]: { ...base, ...patch },
  };
  await db.update(sessions).set({ moduleProgress: next }).where(eq(sessions.id, session.id));
}

export function fluencyPercent(progress: Record<string, ModuleProgress> | undefined): number {
  const completed = Object.values(progress ?? {}).filter((p) => p.completed).length;
  return Math.round((completed / 7) * 100);
}
