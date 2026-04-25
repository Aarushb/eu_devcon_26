import { NextResponse } from "next/server";
import { getOrCreateSession, setSessionLanguage, fluencyPercent } from "@/lib/session";

export async function GET() {
  const session = await getOrCreateSession();
  return NextResponse.json({
    id: session.id,
    language: session.language,
    moduleProgress: session.moduleProgress,
    fluencyPercent: fluencyPercent(session.moduleProgress),
  });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { language?: "en" | "hi" };
  if (body.language === "en" || body.language === "hi") {
    await setSessionLanguage(body.language);
  }
  const session = await getOrCreateSession();
  return NextResponse.json({ ok: true, language: session.language });
}
