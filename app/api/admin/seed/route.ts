import { runSeed } from "@/lib/seed-runner";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const expected = process.env.SEED_TOKEN;
  if (!expected) {
    return new Response("seed disabled — SEED_TOKEN env var is not set", {
      status: 503,
    });
  }
  const auth = req.headers.get("authorization") ?? "";
  const provided = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!provided || provided !== expected) {
    return new Response("unauthorized", { status: 401 });
  }
  try {
    const result = await runSeed();
    return Response.json({ ok: true, ...result });
  } catch (err) {
    console.error("[admin/seed] failed", err);
    return new Response(
      err instanceof Error ? err.message : "seed failed",
      { status: 500 },
    );
  }
}
