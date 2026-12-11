"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AppError } from "@/domain/types";
import { apiFetch } from "./api";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "error"; error: AppError }
  | { status: "ready"; data: T; refreshError: AppError | null };

interface Keyed<T> {
  readonly path: string;
  readonly state: LoadState<T>;
}

export function useApi<T>(path: string) {
  const router = useRouter();
  const [keyed, setKeyed] = useState<Keyed<T> | null>(null);
  const latestRequest = useRef(0);

  const load = useCallback(
    async (isCancelled: () => boolean = () => false) => {
      const requestId = ++latestRequest.current;
      const result = await apiFetch<T>(path);
      if (isCancelled() || requestId !== latestRequest.current) return;
      setKeyed((prev) => {
        if (result.ok) return { path, state: { status: "ready", data: result.data, refreshError: null } };
        // 重新整理失敗時保留畫面上的資料，只顯示提示，避免使用者以為剛送出的單沒存到
        if (prev?.path === path && prev.state.status === "ready" && result.error.code !== "UNAUTHENTICATED") {
          return { path, state: { ...prev.state, refreshError: result.error } };
        }
        return { path, state: { status: "error", error: result.error } };
      });
    },
    [path],
  );

  useEffect(() => {
    let cancelled = false;
    void load(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [load]);

  const state = useMemo<LoadState<T>>(
    () => (keyed?.path === path ? keyed.state : { status: "loading" }),
    [keyed, path],
  );

  useEffect(() => {
    if (state.status === "error" && state.error.code === "UNAUTHENTICATED") router.replace("/login");
  }, [state, router]);

  const reload = useCallback(() => load(), [load]);
  return { state, reload };
}
