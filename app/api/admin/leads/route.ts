import { apiError, requireAdmin } from "@/lib/admin-auth";
import { LeadModel } from "@/models/Lead";

// 後台 API：只有登入的管理員能呼叫
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** 把 query 參數轉成正整數，不合法就用預設值 */
function toPositiveInt(value: string | null, fallback: number) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export async function GET(request: Request) {
  // 1. 在後端驗證登入，沒通過直接回 401，不碰名單
  const auth = await requireAdmin("api/admin/leads");
  if (auth.error) return auth.error;

  try {
    // 2. 分頁參數
    const { searchParams } = new URL(request.url);
    const limit = Math.min(toPositiveInt(searchParams.get("limit"), DEFAULT_LIMIT), MAX_LIMIT);
    const total = await LeadModel.countDocuments();
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(toPositiveInt(searchParams.get("page"), 1), totalPages);

    // 3. 只取需要的欄位，最新的排前面（_id 當第二排序，同一時間的資料分頁時順序才不會亂跳）
    const docs = await LeadModel.find({}, { email: 1, resultType: 1, createdAt: 1 })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return Response.json(
      {
        status: "success",
        leads: docs.map((d) => ({
          id: String(d._id),
          email: d.email,
          resultType: d.resultType,
          createdAt: d.createdAt,
        })),
        pagination: { page, limit, total, totalPages },
      },
      // 名單是個資，不讓瀏覽器或中間的代理伺服器快取
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[api/admin/leads] 查詢失敗：", err);
    return apiError(500, "UNKNOWN", "讀取名單失敗，請稍後再試");
  }
}
