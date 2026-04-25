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

Return ONLY JSON with exactly two fields:
{
  "definition": "1 to 2 short sentences in very simple, common English. No legal jargon. No big words.",
  "image_prompt": "A short, concrete visual scene that illustrates the meaning of the word. Describe people, objects, action, setting — what a picture explaining this word would show. No text or letters in the picture. 1-2 sentences."
}

Both fields are required. The image_prompt should make the meaning visually obvious to someone who cannot read English well.`;

type Out = { definition: string; image_prompt: string };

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
    ? `Word or phrase: "${word}"\n\nContext sentence: "${body.context}"\n\nReturn the JSON.`
    : `Word or phrase: "${word}"\n\nReturn the JSON.`;

  const cmd = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: "application/json",
    accept: "application/json",
    body: JSON.stringify({
      anthropic_version: "bedrock-2023-05-31",
      max_tokens: 400,
      system: SYSTEM,
      messages: [{ role: "user", content: [{ type: "text", text: userMsg }] }],
    }),
  });

  try {
    const res = await getClient().send(cmd);
    const decoded = JSON.parse(new TextDecoder().decode(res.body));
    const text: string = (decoded?.content?.[0]?.text ?? "").trim();
    const parsed = parseJson(text);
    return Response.json({
      definition: parsed.definition,
      imagePrompt: parsed.image_prompt,
    });
  } catch (err) {
    console.error("[api/define] failed", err);
    return Response.json(
      { error: err instanceof Error ? err.message : "define failed" },
      { status: 500 },
    );
  }
}

function parseJson(raw: string): Out {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("model did not return JSON");
  const obj = JSON.parse(raw.slice(start, end + 1)) as Partial<Out>;
  if (!obj.definition) throw new Error("missing definition");
  if (!obj.image_prompt) throw new Error("missing image_prompt");
  return { definition: obj.definition, image_prompt: obj.image_prompt };
}
