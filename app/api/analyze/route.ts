import OpenAI from "openai";
import { QUESTIONS, QUIZ_TITLE, STYLES, type StyleId } from "@/data/questions";
import { scoreAnswers, validateAnswers } from "@/lib/quiz";

// 金鑰只在這支後端程式讀取，不會出現在前端
const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";
const MAX_CHARS = 300;
const TIMEOUT_MS = 30_000;

type ErrorCode =
  | "INVALID_JSON"
  | "INVALID_ANSWERS"
  | "MISSING_API_KEY"
  | "OPENAI_AUTH"
  | "OPENAI_QUOTA"
  | "OPENAI_RATE_LIMIT"
  | "OPENAI_MODEL_NOT_FOUND"
  | "OPENAI_TIMEOUT"
  | "OPENAI_NETWORK"
  | "OPENAI_SERVER"
  | "OPENAI_EMPTY"
  | "UNKNOWN";

function fail(httpStatus: number, code: ErrorCode, message: string) {
  return Response.json({ status: "error", code, message }, { status: httpStatus });
}

export async function POST(request: Request) {
  // 1. 解析並驗證輸入
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "INVALID_JSON", "請求內容不是合法的 JSON，請送出 { \"answers\": [...] }");
  }

  const check = validateAnswers((body as { answers?: unknown } | null)?.answers);
  if (!check.ok) return fail(400, "INVALID_ANSWERS", check.reason);

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return fail(500, "MISSING_API_KEY", "伺服器沒有設定 OPENAI_API_KEY，請在 .env.local 加上後重啟伺服器");
  }

  // 2. 風格由分數決定（結果穩定、可重現），AI 只負責寫分析文字
  const { scores, resultType } = scoreAnswers(check.answers);
  const style = STYLES[resultType];

  // 3. 呼叫 OpenAI
  const client = new OpenAI({ apiKey, timeout: TIMEOUT_MS, maxRetries: 1 });

  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      reasoning_effort: "low",
      max_completion_tokens: 1000,
      messages: [
        { role: "system", content: buildSystemPrompt() },
        { role: "user", content: buildUserPrompt(check.answers, resultType, scores) },
      ],
    });

    const text = completion.choices[0]?.message?.content?.trim();
    if (!text) {
      return fail(502, "OPENAI_EMPTY", "OpenAI 沒有回傳分析內容，請再試一次");
    }

    return Response.json({
      status: "success",
      resultType,
      styleName: style.name,
      analysis: limitLength(text, MAX_CHARS),
      scores,
    });
  } catch (err) {
    console.error("[api/analyze] OpenAI 呼叫失敗：", err);
    return toErrorResponse(err);
  }
}

function buildSystemPrompt() {
  return [
    `你是一位親切、有洞察力的分析師，負責解讀「${QUIZ_TITLE}」這份測驗的結果。`,
    "請用繁體中文、第二人稱「你」撰寫個人化分析。",
    `全文必須在 ${MAX_CHARS} 字以內（建議 200～280 字），不要使用標題、條列或 Markdown 符號，寫成 2～3 段自然的文字。`,
    "內容要具體呼應使用者的作答，包含：他的風格特質、優勢、可能的盲點，以及一個實用建議。",
    "不要更改或質疑系統給定的風格判定。",
  ].join("\n");
}

function buildUserPrompt(answers: string[], resultType: StyleId, scores: Record<StyleId, number>) {
  const qa = QUESTIONS.map((q, i) => {
    const opt = q.options.find((o) => o.id === answers[i])!;
    return `${i + 1}. ${q.text}\n   → ${opt.text}`;
  }).join("\n");

  const scoreLine = (Object.keys(scores) as StyleId[])
    .map((id) => `${STYLES[id].name} ${scores[id]} 分`)
    .join("、");

  return [
    "使用者的作答：",
    qa,
    "",
    `各風格分數：${scoreLine}`,
    `判定結果：${STYLES[resultType].name}（${STYLES[resultType].description}）`,
  ].join("\n");
}

/** 超過字數時，在上限內最後一個句號處截斷；找不到句號才硬切 */
function limitLength(text: string, max: number) {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  const cut = chars.slice(0, max).join("");
  const lastEnd = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("！"), cut.lastIndexOf("？"));
  return lastEnd > max / 2 ? cut.slice(0, lastEnd + 1) : chars.slice(0, max - 1).join("") + "…";
}

function toErrorResponse(err: unknown) {
  if (err instanceof OpenAI.APIConnectionTimeoutError) {
    return fail(504, "OPENAI_TIMEOUT", `OpenAI 超過 ${TIMEOUT_MS / 1000} 秒沒有回應，請稍後再試`);
  }
  if (err instanceof OpenAI.APIConnectionError) {
    return fail(502, "OPENAI_NETWORK", "無法連線到 OpenAI，請檢查伺服器網路");
  }
  if (err instanceof OpenAI.AuthenticationError) {
    return fail(502, "OPENAI_AUTH", "OpenAI 金鑰無效或已被撤銷，請確認 OPENAI_API_KEY");
  }
  if (err instanceof OpenAI.RateLimitError) {
    if (err.code === "insufficient_quota") {
      return fail(502, "OPENAI_QUOTA", "OpenAI 帳戶額度已用完，請到 OpenAI 後台儲值或檢查帳單設定");
    }
    return fail(429, "OPENAI_RATE_LIMIT", "目前請求太頻繁，請稍等幾秒再試");
  }
  if (err instanceof OpenAI.NotFoundError) {
    return fail(502, "OPENAI_MODEL_NOT_FOUND", `找不到模型「${MODEL}」，請確認 OPENAI_MODEL 設定`);
  }
  if (err instanceof OpenAI.InternalServerError) {
    return fail(502, "OPENAI_SERVER", "OpenAI 服務暫時異常，請稍後再試");
  }
  if (err instanceof OpenAI.APIError) {
    return fail(502, "UNKNOWN", `OpenAI 回傳錯誤（${err.status ?? "無狀態碼"}）：${err.message}`);
  }
  return fail(500, "UNKNOWN", `伺服器發生未預期的錯誤：${err instanceof Error ? err.message : String(err)}`);
}
