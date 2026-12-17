import "server-only";
import { connectDB } from "@/lib/mongodb";
import { getSession, type AdminSession } from "@/lib/session";
import { AdminModel } from "@/models/Admin";

export function apiError(httpStatus: number, code: string, message: string) {
  return Response.json({ status: "error", code, message }, { status: httpStatus });
}

/**
 * 後台 API 共用的登入檢查（在後端執行）：
 * 1. cookie 裡的 JWT 要存在、簽章正確、沒過期
 * 2. 這個管理員帳號還在資料庫裡
 * 通過回傳 session；沒通過回傳一個錯誤 Response，呼叫端直接 return 它。
 * 順便確保資料庫已連線。
 */
export async function requireAdmin(
  tag: string
): Promise<{ session: AdminSession; error?: never } | { session?: never; error: Response }> {
  const session = await getSession();
  if (!session) return { error: apiError(401, "UNAUTHORIZED", "請先登入管理員帳號") };

  let adminExists;
  try {
    await connectDB();
    adminExists = await AdminModel.exists({ _id: session.adminId });
  } catch (err) {
    console.error(`[${tag}] 資料庫連線失敗：`, err);
    return { error: apiError(503, "DB_UNAVAILABLE", "目前無法連線到資料庫，請稍後再試") };
  }

  if (!adminExists) {
    return { error: apiError(401, "UNAUTHORIZED", "管理員帳號不存在，請重新登入") };
  }

  return { session };
}
