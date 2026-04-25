import { NextResponse } from "next/server";
import { updateModuleProgress, getOrCreateSession, fluencyPercent } from "@/lib/session";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    moduleNumber: number;
    answered?: number;
    correct?: number;
    completed?: boolean;
  };
  if (typeof body.moduleNumber !== "number") {
    return NextResponse.json({ error: "moduleNumber required" }, { status: 400 });
  }
  await updateModuleProgress(body.moduleNumber, {
    answered: body.answered,
    correct: body.correct,
    completed: body.completed,
  });
  const session = await getOrCreateSession();
  return NextResponse.json({
    ok: true,
    moduleProgress: session.moduleProgress,
    fluencyPercent: fluencyPercent(session.moduleProgress),
  });
}
