import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const REGION = process.env.BEDROCK_IMAGE_REGION ?? process.env.AWS_REGION ?? "us-west-2";
const IMAGE_MODEL_ID =
  process.env.BEDROCK_IMAGE_MODEL_ID ?? "stability.sd3-5-large-v1:0";

let client: BedrockRuntimeClient | null = null;
function getClient(): BedrockRuntimeClient {
  if (!client) client = new BedrockRuntimeClient({ region: REGION });
  return client;
}

export async function POST(req: Request) {
  let body: { word?: string; prompt?: string; context?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const word = (body.word ?? "").trim();
  const userPrompt = (body.prompt ?? "").trim();
  if ((!word && !userPrompt) || (word && word.length > 200) || userPrompt.length > 1000) {
    return Response.json({ error: "word or prompt required, within size limits" }, { status: 400 });
  }

  const scene =
    userPrompt ||
    `A clear illustration of "${word}", showing the meaning visually.`;
  const prompt = `${scene} Simple, clean illustration style with a plain white background. No text, no letters, no watermark.`;
  const negative = "text, words, letters, captions, watermark, logo, signature, blurry, low quality";

  const cmd = new InvokeModelCommand({
    modelId: IMAGE_MODEL_ID,
    contentType: "application/json",
    accept: "application/json",
    body: JSON.stringify({
      prompt,
      mode: "text-to-image",
      negative_prompt: negative,
      aspect_ratio: "1:1",
      output_format: "png",
    }),
  });

  try {
    const res = await getClient().send(cmd);
    const decoded = JSON.parse(new TextDecoder().decode(res.body)) as {
      images?: string[];
      finish_reasons?: (string | null)[];
      seeds?: number[];
      message?: string;
    };
    if (decoded.message) {
      console.error("[api/define/image] model error", decoded.message);
      return Response.json({ error: decoded.message }, { status: 500 });
    }
    const reason = decoded.finish_reasons?.[0];
    if (reason && reason !== null && reason !== "SUCCESS") {
      // CONTENT_FILTERED or similar.
      console.warn("[api/define/image] non-success finish", reason);
    }
    const b64 = decoded.images?.[0];
    if (!b64) {
      return Response.json({ error: "no image returned" }, { status: 500 });
    }
    return Response.json({ imageDataUrl: `data:image/png;base64,${b64}` });
  } catch (err) {
    console.error("[api/define/image] failed", err);
    return Response.json(
      { error: err instanceof Error ? err.message : "image failed" },
      { status: 500 },
    );
  }
}
