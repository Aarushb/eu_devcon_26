import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REGION = process.env.AWS_REGION ?? "us-west-2";
const MODEL_ID =
  process.env.BEDROCK_MODEL_ID ?? "us.anthropic.claude-haiku-4-5-20251001-v1:0";

let client: BedrockRuntimeClient | null = null;
function getClient(): BedrockRuntimeClient {
  if (!client) client = new BedrockRuntimeClient({ region: REGION });
  return client;
}

const SYSTEM = `You explain words to a beginner English-as-a-second-language student studying for the Alberta Basic Security Training exam.

Reply in 1 to 2 short sentences. Use only common, everyday English words. No legal jargon. No big words. If the word is technical, say what it means in normal life.

Output only the explanation. No preamble, no markdown, no quotes.`;

export async function POST(req: Request) {
  let body: { word?: string; context?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const word = (body.word ?? "").trim();
  if (!word || word.length > 200) {
    return Response.json({ error: "word required, <200 chars" }, { status: 400 });
  }

  const userMsg = body.context
    ? `Word or phrase: "${word}"\n\nContext sentence: "${body.context}"\n\nExplain in very simple English.`
    : `Explain "${word}" in very simple English.`;

  const cmd = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: "application/json",
    accept: "application/json",
    body: JSON.stringify({
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: 200,
      system: SYSTEM,
      messages: [{ role: "user", content: [{ type: "text", text: userMsg }] }],
    }),
  });

  try {
    const res = await getClient().send(cmd);
    const decoded = JSON.parse(new TextDecoder().decode(res.body));
    const text: string = (decoded?.content?.[0]?.text ?? "").trim();
    return Response.json({ definition: text });
  } catch (err) {
    console.error("[api/define] failed", err);
    return Response.json(
      { error: err instanceof Error ? err.message : "define failed" },
      { status: 500 },
    );
  }
}
