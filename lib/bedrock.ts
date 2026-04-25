import { BedrockRuntimeClient, InvokeModelCommand } from "@aws-sdk/client-bedrock-runtime";
import { SCENARIO_SYSTEM_PROMPT, buildScenarioUserMessage } from "./prompts/scenario";
import { REPORT_SYSTEM_PROMPT, buildReportUserMessage } from "./prompts/report";

const MODEL_ID = process.env.BEDROCK_MODEL_ID ?? "us.anthropic.claude-haiku-4-5-20251001-v1:0";
const REGION = process.env.AWS_REGION ?? "us-west-2";

export type ScenarioFeedback = {
  sufficient: boolean;
  score: number;
  asked_clarifying: boolean;
  identified_role: boolean;
  professional_tone: boolean;
  summary: string;
  strengths: string[];
  improvements: string[];
  esl_coaching: { phrase: string; suggested: string; why: string }[];
};

export type ReportFeedback = {
  score: number;
  rubric: {
    completeness: { pass: boolean; note: string };
    language_objectivity: {
      pass: boolean;
      note: string;
      flagged: { sentence: string; rewrite: string }[];
    };
    legal_accuracy: { pass: boolean; note: string };
    professional_clarity: { pass: boolean; note: string };
  };
  annotations: {
    paragraph_index: number;
    category: "completeness" | "language_objectivity" | "legal_accuracy" | "professional_clarity";
    comment: string;
  }[];
  esl_coaching: { phrase: string; suggested: string; why: string }[];
  summary: string;
};

let client: BedrockRuntimeClient | null = null;
function getClient(): BedrockRuntimeClient {
  if (!client) client = new BedrockRuntimeClient({ region: REGION });
  return client;
}

async function invokeClaude(system: string, user: string): Promise<string> {
  const body = {
    anthropic_version: "bedrock-2023-05-31",
    max_tokens: 1024,
    system,
    messages: [{ role: "user", content: [{ type: "text", text: user }] }],
  };
  const cmd = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: "application/json",
    accept: "application/json",
    body: JSON.stringify(body),
  });
  const res = await getClient().send(cmd);
  const decoded = JSON.parse(new TextDecoder().decode(res.body));
  const text: string = decoded?.content?.[0]?.text ?? "";
  return text.trim();
}

function parseJsonish<T>(raw: string): T {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Bedrock did not return JSON");
  return JSON.parse(raw.slice(start, end + 1)) as T;
}

export async function evaluateScenarioResponse(args: {
  stagePrompt: string;
  expectations: string[];
  studentResponse: string;
}): Promise<ScenarioFeedback> {
  const raw = await invokeClaude(SCENARIO_SYSTEM_PROMPT, buildScenarioUserMessage(args));
  return parseJsonish<ScenarioFeedback>(raw);
}

export async function evaluateReport(args: {
  facts: string;
  report: string;
}): Promise<ReportFeedback> {
  const raw = await invokeClaude(REPORT_SYSTEM_PROMPT, buildReportUserMessage(args));
  return parseJsonish<ReportFeedback>(raw);
}
