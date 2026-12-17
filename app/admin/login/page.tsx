"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function AdminLoginPage() {
  const [state, action, pending] = useActionState(login, undefined);

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form
        action={action}
        className="w-full max-w-sm space-y-4 rounded-xl border border-zinc-200 bg-surface p-6 shadow-sm dark:border-zinc-800"
      >
        <h1 className="text-xl font-semibold">管理員登入</h1>

        <label className="block space-y-1">
          <span className="text-sm">Email</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="username"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm">密碼</span>
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="w-full rounded-md border border-zinc-300 px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-brand py-2 font-medium text-brand-ink transition hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "登入中…" : "登入"}
        </button>

        {state && (
          <p
            role="status"
            className={state.ok ? "text-sm text-green-600" : "text-sm text-red-600"}
          >
            {state.message}
          </p>
        )}
      </form>
    </main>
  );
}
