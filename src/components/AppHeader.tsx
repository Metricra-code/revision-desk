"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Viewer } from "@/domain/types";
import { apiFetch } from "@/lib/api";
import { useApi } from "@/lib/useApi";

export function AppHeader() {
  const router = useRouter();
  const { state } = useApi<Viewer>("/api/me");

  async function logout() {
    await apiFetch("/api/session", { method: "DELETE" });
    router.replace("/login");
  }

  return (
    <header className="border-b border-ink/15">
      <div className="mx-auto flex max-w-4xl items-baseline justify-between gap-4 px-5 py-4">
        <Link href="/projects" className="flex items-baseline gap-3">
          <span className="font-serif text-lg font-extrabold tracking-wide">修改單收件匣</span>
          <span className="hidden font-mono text-xs tracking-[0.2em] text-pencil sm:inline">REVISION DESK</span>
        </Link>
        {state.status === "ready" && (
          <div className="flex items-baseline gap-4 text-sm">
            <span className="hidden text-ink-soft sm:inline">
              {state.data.name}
            </span>
            <button onClick={logout} className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">
              登出
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
