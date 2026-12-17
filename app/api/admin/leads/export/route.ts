import * as XLSX from "xlsx";
import { STYLES } from "@/data/questions";
import { apiError, requireAdmin } from "@/lib/admin-auth";
import { LeadModel } from "@/models/Lead";

// 後台 API：把全部名單匯出成 Excel，只有登入的管理員能呼叫
const TIME_ZONE = "Asia/Taipei";

/** 依台灣時間取出年月日時分，避免部署在 UTC 主機時日期差一天 */
function taipeiParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { y: get("year"), m: get("month"), d: get("day"), hh: get("hour"), mm: get("minute") };
}

function styleLabel(code: string) {
  return code in STYLES ? STYLES[code as keyof typeof STYLES].name : code;
}

export async function GET() {
  // 1. 在後端驗證登入，沒通過直接回 401，不碰名單
  const auth = await requireAdmin("api/admin/leads/export");
  if (auth.error) return auth.error;

  try {
    // 2. 撈全部名單，最新的排前面（和後台列表同順序）
    const docs = await LeadModel.find({}, { email: 1, resultType: 1, createdAt: 1 })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    if (docs.length === 0) {
      return apiError(404, "NO_DATA", "目前沒有名單可以下載");
    }

    // 3. 組成表格：第一列是欄位名稱
    const rows = docs.map((d) => {
      const t = taipeiParts(new Date(d.createdAt));
      return [d.email, styleLabel(d.resultType), `${t.y}-${t.m}-${t.d} ${t.hh}:${t.mm}`];
    });
    const sheet = XLSX.utils.aoa_to_sheet([["Email", "風格", "填答時間"], ...rows]);
    sheet["!cols"] = [{ wch: 32 }, { wch: 10 }, { wch: 18 }]; // 欄寬

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "名單");
    const file: Buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    // 4. 回傳檔案，檔名帶今天的日期（台灣時間）
    const today = taipeiParts(new Date());
    const filename = `leads-${today.y}-${today.m}-${today.d}.xlsx`;

    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[api/admin/leads/export] 產生 Excel 失敗：", err);
    return apiError(500, "UNKNOWN", "產生 Excel 失敗，請稍後再試");
  }
}
