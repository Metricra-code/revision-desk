import type { AppError, Result } from "@/domain/types";

const NETWORK_ERROR: AppError = { code: "NETWORK", message: "連線失敗，請檢查網路後重試" };

export async function apiFetch<T>(path: string, init?: { method?: string; body?: unknown }): Promise<Result<T>> {
  try {
    const response = await fetch(path, {
      method: init?.method ?? "GET",
      headers: init?.body === undefined ? undefined : { "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null);
    if (response.ok && payload && "data" in payload) return { ok: true, data: payload.data as T };
    return { ok: false, error: payload?.error ?? { code: "INTERNAL", message: `伺服器發生錯誤（${response.status}），請稍後再試` } };
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
}
