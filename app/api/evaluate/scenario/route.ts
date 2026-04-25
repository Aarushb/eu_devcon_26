import { NextResponse } from "next/server";
import { evaluateScenarioResponse } from "@/lib/bedrock";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    stagePrompt: string;
    expectations: string[];
    studentResponse: string;
  };
  if (!body.stagePrompt || !body.studentResponse) {
    return NextResponse.json({ error: "stagePrompt and studentResponse required" }, { status: 400 });
  }
  try {
    const feedback = await evaluateScenarioResponse({
      stagePrompt: body.stagePrompt,
      expectations: body.expectations ?? [],
      studentResponse: body.studentResponse,
    });
    return NextResponse.json(feedback);
  } catch (err) {
    console.error("scenario evaluation failed", err);
    return NextResponse.json({ error: "evaluation_failed" }, { status: 500 });
  }
}
