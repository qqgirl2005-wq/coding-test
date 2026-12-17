import { STYLES, type StyleId } from "@/data/questions";
import { connectDB } from "@/lib/mongodb";
import { scoreAnswers, validateAnswers } from "@/lib/quiz";
import { LeadModel } from "@/models/Lead";

// 公開 API：填測驗的人不用登入就能呼叫
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_EMAIL = 254;
const MAX_RESULT = 2000;

type ErrorCode = "INVALID_JSON" | "INVALID_INPUT" | "DB_UNAVAILABLE" | "UNKNOWN";

function fail(httpStatus: number, code: ErrorCode, message: string) {
  return Response.json({ status: "error", code, message }, { status: httpStatus });
}

export async function POST(request: Request) {
  // 1. 解析輸入
  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object") throw new Error();
    body = parsed;
  } catch {
    return fail(400, "INVALID_JSON", "請求內容不是合法的 JSON 物件");
  }

  // 2. 驗證 email
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) return fail(400, "INVALID_INPUT", "請填寫 email");
  if (email.length > MAX_EMAIL || !EMAIL_RE.test(email)) {
    return fail(400, "INVALID_INPUT", `email 格式不正確：「${String(body.email)}」`);
  }

  // 3. 驗證答案
  const check = validateAnswers(body.answers);
  if (!check.ok) return fail(400, "INVALID_INPUT", check.reason);

  // 4. 驗證分析結果
  const result = typeof body.result === "string" ? body.result.trim() : "";
  if (!result) return fail(400, "INVALID_INPUT", "缺少 result（分析全文）");
  if (result.length > MAX_RESULT) {
    return fail(400, "INVALID_INPUT", `result 太長（上限 ${MAX_RESULT} 字）`);
  }

  // 5. 驗證風格代號：必須存在，且要和答案算出來的結果一致，避免存進對不上的資料
  const resultType = body.resultType;
  if (typeof resultType !== "string" || !(resultType in STYLES)) {
    const valid = Object.keys(STYLES).join("/");
    return fail(400, "INVALID_INPUT", `resultType「${String(resultType)}」不是有效的風格代號（可用：${valid}）`);
  }
  const expected = scoreAnswers(check.answers).resultType;
  if (resultType !== expected) {
    return fail(
      400,
      "INVALID_INPUT",
      `resultType「${resultType}」和答案算出來的「${expected}」不一致，請用 /api/analyze 回傳的值`
    );
  }

  // 6. 連線資料庫
  try {
    await connectDB();
  } catch (err) {
    console.error("[api/leads] 資料庫連線失敗：", err);
    return fail(503, "DB_UNAVAILABLE", "目前無法連線到資料庫，請稍後再試");
  }

  // 7. upsert：同一個 email 更新內容，沒有就新增
  try {
    const created = await upsertLead(email, check.answers, result, resultType as StyleId);
    return Response.json({
      status: "success",
      created,
      message: created ? "已儲存你的測驗結果" : "已更新你先前的測驗結果",
    });
  } catch (err) {
    console.error("[api/leads] 寫入失敗：", err);
    return fail(500, "UNKNOWN", `儲存失敗：${err instanceof Error ? err.message : String(err)}`);
  }
}

/** 回傳 true 代表新增，false 代表更新既有資料 */
async function upsertLead(email: string, answers: string[], result: string, resultType: StyleId) {
  const run = () =>
    LeadModel.findOneAndUpdate(
      { email },
      { $set: { answers, result, resultType } },
      { upsert: true, runValidators: true, includeResultMetadata: true }
    );

  try {
    const res = await run();
    return !res.lastErrorObject?.updatedExisting;
  } catch (err) {
    // 同一個 email 幾乎同時送出兩次時，兩邊都可能嘗試新增，其中一邊會撞到唯一索引。
    // 這時資料已經存在了，重跑一次就會變成「更新」。
    if ((err as { code?: number }).code === 11000) {
      await run();
      return false;
    }
    throw err;
  }
}
