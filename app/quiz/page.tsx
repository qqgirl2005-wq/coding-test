"use client";

import { useState } from "react";
import Link from "next/link";
import { QUESTIONS, QUIZ_TITLE, STYLES } from "@/data/questions";

type Analysis = { resultType: string; styleName: string; analysis: string };

type Step =
  | { name: "quiz"; index: number }
  | { name: "email" }
  | { name: "loading"; message: string }
  | { name: "error"; message: string }
  | { name: "result"; data: Analysis };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** 呼叫 API，任何失敗都轉成一句看得懂的錯誤訊息丟出 */
async function postJSON<T>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("無法連線到伺服器，請檢查網路後再試一次");
  }

  let data: { status?: string; message?: string } & T;
  try {
    data = await res.json();
  } catch {
    throw new Error(`伺服器回應格式錯誤（HTTP ${res.status}），請稍後再試`);
  }

  if (!res.ok || data.status !== "success") {
    throw new Error(data.message || `發生未知錯誤（HTTP ${res.status}）`);
  }
  return data;
}

export default function QuizPage() {
  const [step, setStep] = useState<Step>({ name: "quiz", index: 0 });
  const [answers, setAnswers] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  // AI 分析成功但存檔失敗時保留下來，重試時不用再叫一次 AI
  const [pendingAnalysis, setPendingAnalysis] = useState<Analysis | null>(null);

  function choose(index: number, optionId: string) {
    const next = [...answers];
    next[index] = optionId;
    setAnswers(next);
    setStep(index + 1 < QUESTIONS.length ? { name: "quiz", index: index + 1 } : { name: "email" });
  }

  async function submit() {
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setEmailError("請輸入正確的 Email");
      return;
    }
    setEmailError("");

    try {
      let analysis = pendingAnalysis;
      if (!analysis) {
        setStep({ name: "loading", message: "AI 正在分析你的答案…" });
        analysis = await postJSON<Analysis>("/api/analyze", { answers });
        setPendingAnalysis(analysis);
      }

      setStep({ name: "loading", message: "正在儲存結果…" });
      await postJSON("/api/leads", {
        email: trimmed,
        answers,
        result: analysis.analysis,
        resultType: analysis.resultType,
      });

      // 兩支 API 都成功才顯示結果：Email 沒存進去就看不到分析
      setStep({ name: "result", data: analysis });
    } catch (err) {
      setStep({ name: "error", message: err instanceof Error ? err.message : String(err) });
    }
  }

  function restart() {
    setAnswers([]);
    setPendingAnalysis(null);
    setStep({ name: "quiz", index: 0 });
  }

  return (
    <main className="flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 pt-6 pb-12 sm:px-8 sm:pt-10">
        <header className="flex items-center justify-between text-sm">
          <Link href="/" className="font-semibold tracking-[0.2em] text-brand">
            CODING STYLE QUIZ
          </Link>
          {step.name === "quiz" && (
            <span className="tabular-nums text-muted">
              {String(step.index + 1).padStart(2, "0")} / {String(QUESTIONS.length).padStart(2, "0")}
            </span>
          )}
        </header>

        {(step.name === "quiz" || step.name === "email") && (
          <ProgressBar
            current={step.name === "quiz" ? step.index + 1 : QUESTIONS.length}
            total={QUESTIONS.length}
          />
        )}

        <div className="flex flex-1 flex-col justify-center py-10 sm:py-14">
          {step.name === "quiz" && (
            <QuestionView
              // key 改變時整塊重新掛載，觸發進場動畫
              key={step.index}
              index={step.index}
              selected={answers[step.index]}
              onChoose={(id) => choose(step.index, id)}
              onBack={() => setStep({ name: "quiz", index: step.index - 1 })}
            />
          )}

          {step.name === "email" && (
            <form
              className="motion-safe:animate-enter"
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
            >
              <p className="text-sm font-semibold text-brand">全部答完了</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                輸入 Email，看你的專屬分析
              </h2>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email"
                aria-invalid={!!emailError}
                className="mt-8 h-14 w-full rounded-2xl border border-line bg-surface px-5 text-lg outline-none transition placeholder:text-muted/60 focus:border-brand focus:ring-4 focus:ring-brand/15"
                autoFocus
              />
              {emailError && <p className="mt-3 text-sm text-red-600">{emailError}</p>}
              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  className="h-12 rounded-full px-5 text-muted transition hover:text-foreground"
                  onClick={() => setStep({ name: "quiz", index: QUESTIONS.length - 1 })}
                >
                  ← 回上一題
                </button>
                <button
                  type="submit"
                  className="h-14 rounded-full bg-brand px-8 text-lg font-semibold text-brand-ink transition hover:opacity-90 active:scale-[0.98] sm:ml-auto"
                >
                  送出並查看結果
                </button>
              </div>
            </form>
          )}

          {step.name === "loading" && (
            <div
              className="motion-safe:animate-enter flex flex-col items-center text-center"
              role="status"
              aria-live="polite"
            >
              <span className="relative flex h-14 w-14">
                <span className="absolute inset-0 rounded-full bg-brand/20 motion-safe:animate-ping" />
                <span className="relative m-auto h-6 w-6 rounded-full bg-brand" />
              </span>
              <p className="mt-8 text-2xl font-semibold tracking-tight">{step.message}</p>
              <p className="mt-2 text-muted">通常需要幾秒鐘，請不要關閉頁面。</p>
            </div>
          )}

          {step.name === "error" && (
            <div className="motion-safe:animate-enter" role="alert">
              <p className="text-sm font-semibold text-red-600">出了點問題</p>
              <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight">{step.message}</h2>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  className="h-14 rounded-full bg-brand px-8 text-lg font-semibold text-brand-ink transition hover:opacity-90 active:scale-[0.98]"
                  onClick={submit}
                >
                  再試一次
                </button>
                <button
                  className="h-14 rounded-full border border-line bg-surface px-8 transition hover:border-foreground/30"
                  onClick={() => setStep({ name: "email" })}
                >
                  修改 Email
                </button>
              </div>
            </div>
          )}

          {step.name === "result" && <ResultCard data={step.data} onRestart={restart} />}
        </div>
      </div>
    </main>
  );
}

function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <div
      className="mt-4 h-1 w-full overflow-hidden rounded-full bg-line"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={current}
    >
      <div
        className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
        style={{ width: `${(current / total) * 100}%` }}
      />
    </div>
  );
}

function QuestionView({
  index,
  selected,
  onChoose,
  onBack,
}: {
  index: number;
  selected?: string;
  onChoose: (optionId: string) => void;
  onBack: () => void;
}) {
  const q = QUESTIONS[index];
  return (
    <div>
      <p className="motion-safe:animate-enter text-sm font-semibold text-brand">
        第 {index + 1} 題
      </p>
      <h2 className="motion-safe:animate-enter mt-3 text-2xl font-bold leading-snug tracking-tight [animation-delay:40ms] sm:text-4xl sm:leading-tight">
        {q.text}
      </h2>
      <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2">
        {q.options.map((o, i) => {
          const isSelected = selected === o.id;
          return (
            <button
              key={o.id}
              onClick={() => onChoose(o.id)}
              aria-pressed={isSelected}
              style={{ animationDelay: `${100 + i * 50}ms` }}
              className={`motion-safe:animate-enter group flex min-h-16 items-center gap-4 rounded-2xl border p-4 text-left text-base transition sm:p-5 sm:text-lg ${
                isSelected
                  ? "border-brand bg-brand-soft"
                  : "border-line bg-surface hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[0_6px_20px_-12px_rgba(0,0,0,0.25)]"
              } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.99]`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition ${
                  isSelected
                    ? "bg-brand text-brand-ink"
                    : "bg-background text-muted group-hover:bg-brand-soft group-hover:text-brand"
                }`}
              >
                {o.id}
              </span>
              <span className="leading-snug">{o.text}</span>
            </button>
          );
        })}
      </div>
      {index > 0 && (
        <button
          className="mt-8 text-sm text-muted transition hover:text-foreground"
          onClick={onBack}
        >
          ← 上一題
        </button>
      )}
    </div>
  );
}

/** 結果卡：設計成可以直接截圖分享的樣子 */
function ResultCard({ data, onRestart }: { data: Analysis; onRestart: () => void }) {
  const description =
    data.resultType in STYLES ? STYLES[data.resultType as keyof typeof STYLES].description : null;

  return (
    <div className="motion-safe:animate-pop mx-auto w-full max-w-xl">
      <article className="overflow-hidden rounded-[28px] bg-surface shadow-[0_30px_80px_-40px_rgba(30,30,80,0.45)] ring-1 ring-line">
        <div className="relative overflow-hidden bg-brand px-7 pt-9 pb-10 text-brand-ink sm:px-10 sm:pt-12 sm:pb-14">
          {/* 背景的大字浮水印 */}
          <span
            aria-hidden
            className="pointer-events-none absolute -right-4 -bottom-14 select-none text-[11rem] leading-none font-black opacity-[0.12] sm:-bottom-20 sm:text-[15rem]"
          >
            {data.styleName.slice(0, 1)}
          </span>
          <p className="relative text-sm font-medium opacity-80">你的 Coding 風格是</p>
          <h2 className="relative mt-3 text-5xl font-bold tracking-tight sm:text-7xl">
            {data.styleName}
          </h2>
          {description && (
            <p className="relative mt-5 max-w-md text-base leading-relaxed opacity-90 sm:text-lg">
              {description}
            </p>
          )}
        </div>

        <div className="px-7 py-8 sm:px-10 sm:py-10">
          <p className="text-xs font-semibold tracking-[0.2em] text-brand">AI 風格分析</p>
          <p className="mt-4 whitespace-pre-line text-base leading-[1.85] sm:text-lg">
            {data.analysis}
          </p>
        </div>

        <footer className="flex items-center gap-3 border-t border-line px-7 py-4 text-sm text-muted sm:px-10">
          <span className="h-2 w-2 shrink-0 rounded-full bg-brand" />
          <span className="truncate">{QUIZ_TITLE}</span>
        </footer>
      </article>

      <p className="mt-5 text-center text-sm text-muted">截圖分享給朋友，看看大家是哪一派</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          className="h-12 rounded-full bg-brand px-7 font-semibold text-brand-ink transition hover:opacity-90 active:scale-[0.98]"
          onClick={onRestart}
        >
          重新測驗
        </button>
        <Link
          href="/"
          className="inline-flex h-12 items-center justify-center rounded-full border border-line bg-surface px-7 transition hover:border-foreground/30"
        >
          回首頁
        </Link>
      </div>
    </div>
  );
}
