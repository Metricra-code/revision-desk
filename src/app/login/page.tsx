"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AppError } from "@/domain/types";
import { ErrorBox } from "@/components/StatusView";
import { apiFetch } from "@/lib/api";

const DEMO_ACCOUNTS = [
  { id: "u-studio", role: "工作室", label: "彩虹工作室・PM 小美", hint: "看得到所有專案，負責更新處理狀態" },
  { id: "u-client-a", role: "客戶", label: "晨光咖啡", hint: "兩個專案，其中「菜單設計」的合約修改次數已用完" },
  { id: "u-client-b", role: "客戶", label: "森林花店", hint: "只看得到自己的專案" },
];

export default function LoginPage() {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<AppError | null>(null);

  async function loginAs(userId: string) {
    setPending(userId);
    setError(null);
    const result = await apiFetch("/api/session", { method: "POST", body: { userId } });
    if (result.ok) return router.replace("/projects");
    setPending(null);
    setError(result.error);
  }

  return (
    <main className="mx-auto grid w-full max-w-4xl flex-1 gap-10 px-5 py-12 md:grid-cols-[1.1fr_1fr] md:items-center md:py-20">
      <section>
        <p className="font-mono text-xs tracking-[0.25em] text-pencil">REVISION DESK</p>
        <h1 className="mt-3 font-serif text-5xl font-extrabold leading-[1.15] sm:text-6xl">
          修改需求，
          <br />
          一張一張收。
        </h1>
        <p className="mt-6 max-w-[34ch] text-lg leading-relaxed text-ink-soft">
          客戶把 LINE 上零散的「再大一點」「上次那個顏色」貼進來，變成有編號、有狀態、算得出次數的修改單。
        </p>
      </section>

      <section className="sheet perforated px-5 pt-5 sm:px-6">
        <div className="flex items-baseline justify-between border-b border-dashed border-rule pb-3">
          <h2 className="font-serif font-extrabold">選一個示範身分</h2>
          <span className="font-mono text-xs text-pencil">免密碼</span>
        </div>
        <ul className="divide-y divide-rule/70">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.id}>
              <button
                onClick={() => loginAs(account.id)}
                disabled={pending !== null}
                className="group flex w-full items-start gap-4 py-4 text-left disabled:opacity-50"
              >
                <span className="mt-0.5 w-12 shrink-0 text-xs tracking-widest text-pencil">{account.role}</span>
                <span className="flex-1">
                  <span className="block font-medium underline-offset-4 group-hover:underline">
                    {pending === account.id ? "登入中…" : account.label}
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">{account.hint}</span>
                </span>
                <span aria-hidden className="text-pencil transition-transform duration-200 group-hover:translate-x-1">→</span>
              </button>
            </li>
          ))}
        </ul>
        {error && <div className="pb-4"><ErrorBox error={error} /></div>}
        <p className="pb-1 text-xs text-pencil">示範資料存在記憶體，伺服器重啟後會重置。</p>
      </section>
    </main>
  );
}
