import { NextResponse } from "next/server";
import { transcribeAudio } from "@/lib/transcribe";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const mime = req.headers.get("content-type") ?? "audio/webm";
  const audio = await req.arrayBuffer();
  const { transcript } = await transcribeAudio({ audio, mime });
  return NextResponse.json({ transcript });
}
