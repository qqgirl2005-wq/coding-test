"use client";

import { useEffect } from "react";

// 畫面程式本身出錯時顯示這頁，避免白畫面
export default function QuizError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center">
      <div className="mx-auto w-full max-w-xl px-5 py-16 sm:px-8" role="alert">
        <p className="text-sm font-semibold tracking-[0.2em] text-brand">ERROR</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight">頁面發生錯誤</h2>
        <p className="mt-4 text-muted">{error instanceof Error ? error.message : "未知錯誤"}</p>
        <button
          className="mt-8 h-12 rounded-full bg-brand px-6 font-semibold text-brand-ink transition hover:opacity-90"
          onClick={() => retry()}
        >
          重新載入
        </button>
      </div>
    </main>
  );
}
