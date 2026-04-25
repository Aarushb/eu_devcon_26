import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { reportSubmissions } from "@/lib/db/schema";
import { evaluateReport } from "@/lib/bedrock";
import { getOrCreateSession } from "@/lib/session";

export async function POST(req: Request) {
  const body = (await req.json()) as {
    facts: string;
    report: string;
    scenarioId?: string;
    submissionId?: string;
    isFinal?: boolean;
  };
  if (!body.facts || !body.report) {
    return NextResponse.json({ error: "facts and report required" }, { status: 400 });
  }

  const session = await getOrCreateSession();
  const feedback = await evaluateReport({ facts: body.facts, report: body.report });

  let submissionId = body.submissionId;
  if (submissionId) {
    await db
      .update(reportSubmissions)
      .set({
        content: body.report,
        feedback,
        score: feedback.score ?? null,
        isFinal: Boolean(body.isFinal),
      })
      .where(eq(reportSubmissions.id, submissionId));
  } else {
    const [row] = await db
      .insert(reportSubmissions)
      .values({
        sessionId: session.id,
        scenarioId: body.scenarioId ?? null,
        content: body.report,
        feedback,
        score: feedback.score ?? null,
        isFinal: Boolean(body.isFinal),
      })
      .returning();
    submissionId = row.id;
  }

  return NextResponse.json({ submissionId, feedback });
}
