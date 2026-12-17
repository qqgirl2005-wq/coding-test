import Link from "next/link";
import { QUESTIONS, QUIZ_INTRO, QUIZ_TITLE, STYLES } from "@/data/questions";

export default function Home() {
  return (
    <main className="flex flex-1 items-center">
      <section className="mx-auto w-full max-w-3xl px-5 py-16 sm:px-8 sm:py-24">
        <p className="motion-safe:animate-enter text-sm font-semibold tracking-[0.2em] text-brand">
          CODING STYLE QUIZ
        </p>
        <h1 className="motion-safe:animate-enter mt-4 text-4xl font-bold leading-tight tracking-tight [animation-delay:60ms] sm:text-6xl sm:leading-[1.1]">
          {QUIZ_TITLE}
        </h1>
        <p className="motion-safe:animate-enter mt-6 max-w-xl text-lg leading-relaxed text-muted [animation-delay:120ms] sm:text-xl">
          {QUIZ_INTRO}
        </p>

        <ul className="motion-safe:animate-enter mt-8 flex flex-wrap gap-2 [animation-delay:180ms]">
          {Object.values(STYLES).map((s) => (
            <li
              key={s.name}
              className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm"
            >
              {s.name}
            </li>
          ))}
        </ul>

        <div className="motion-safe:animate-enter mt-10 flex flex-col gap-4 [animation-delay:240ms] sm:flex-row sm:items-center">
          <Link
            href="/quiz"
            className="inline-flex h-14 items-center justify-center rounded-full bg-brand px-8 text-lg font-semibold text-brand-ink transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98]"
          >
            開始測驗 →
          </Link>
          <span className="text-center text-sm text-muted sm:text-left">
            共 {QUESTIONS.length} 題 · 約 2 分鐘
          </span>
        </div>
      </section>
    </main>
  );
}
