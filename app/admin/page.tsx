"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { STYLES } from "@/data/questions";

type Lead = { id: string; email: string; resultType: string; createdAt: string };
type Pagination = { page: number; limit: number; total: number; totalPages: number };

const timeFormat = new Intl.DateTimeFormat("zh-TW", {
  dateStyle: "medium",
  timeStyle: "short",
});

function styleName(code: string) {
  return code in STYLES ? STYLES[code as keyof typeof STYLES].name : null;
}

// 這個頁面只負責顯示；名單資料一定要經過 /api/admin/leads，由後端驗證登入
export default function AdminPage() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/admin/leads?page=${page}`, { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.message ?? "讀取名單失敗");
          return;
        }
        setLeads(data.leads);
        setPagination(data.pagination);
      } catch {
        if (!cancelled) setError("網路錯誤，請稍後再試");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [page, router]);

  // Excel 檔是後端產生的，前端只負責把收到的檔案存下來
  async function downloadExcel() {
    setDownloading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/leads/export", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.message ?? "下載失敗，請稍後再試");
        return;
      }
      // 檔名用後端給的（帶日期），拿不到才用預設
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const filename = disposition.match(/filename="([^"]+)"/)?.[1] ?? "leads.xlsx";
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError("網路錯誤，請稍後再試");
    } finally {
      setDownloading(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">名單</h1>
          {pagination && (
            <p className="text-sm text-zinc-500">共 {pagination.total} 筆</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={downloadExcel}
            disabled={!pagination || pagination.total === 0 || downloading}
            className="rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-brand-ink transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {downloading ? "產生中…" : "下載 Excel"}
          </button>
          <button
            onClick={logout}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            登出
          </button>
        </div>
      </header>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-surface dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="px-3 py-2 font-medium sm:px-4">Email</th>
              <th className="px-3 py-2 font-medium sm:px-4">風格</th>
              <th className="px-3 py-2 font-medium sm:px-4">填答時間</th>
            </tr>
          </thead>
          <tbody className={loading ? "opacity-50" : undefined}>
            {leads.map((lead) => (
              <tr key={lead.id} className="border-t border-zinc-200 align-top dark:border-zinc-800">
                <td className="px-3 py-2.5 break-all sm:px-4">{lead.email}</td>
                {/* 窄螢幕時代號和中文名稱上下排，避免表格被撐寬 */}
                <td className="px-3 py-2.5 sm:px-4">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                    <code className="text-xs">{lead.resultType}</code>
                    {styleName(lead.resultType) && (
                      <span className="text-zinc-500">{styleName(lead.resultType)}</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2.5 tabular-nums sm:px-4 sm:whitespace-nowrap">
                  {timeFormat.format(new Date(lead.createdAt))}
                </td>
              </tr>
            ))}
            {!loading && leads.length === 0 && !error && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-zinc-500">
                  目前還沒有名單
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-4 text-sm">
          <button
            onClick={() => setPage(pagination.page - 1)}
            disabled={loading || pagination.page <= 1}
            className="rounded-md border border-zinc-300 px-3 py-1.5 disabled:opacity-40 dark:border-zinc-700"
          >
            上一頁
          </button>
          <span>
            第 {pagination.page} / {pagination.totalPages} 頁
          </span>
          <button
            onClick={() => setPage(pagination.page + 1)}
            disabled={loading || pagination.page >= pagination.totalPages}
            className="rounded-md border border-zinc-300 px-3 py-1.5 disabled:opacity-40 dark:border-zinc-700"
          >
            下一頁
          </button>
        </nav>
      )}
    </main>
  );
}
