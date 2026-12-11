"use client";

import { useState } from "react";
import { canTransition } from "@/domain/rules";
import type { AppError, ItemStatus, RevisionItem } from "@/domain/types";
import { apiFetch } from "@/lib/api";
import { STATUS_LABEL, STATUS_MARK } from "@/lib/labels";

const STATUSES: readonly ItemStatus[] = ["todo", "doing", "done"];

interface Props {
  item: RevisionItem;
  onChanged?: (itemId: string, status: ItemStatus) => void;
}

export function ItemStatusControl({ item, onChanged }: Props) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  async function change(status: ItemStatus) {
    setSaving(true);
    setError(null);
    const result = await apiFetch<RevisionItem>(`/api/items/${item.id}`, { method: "PATCH", body: { status } });
    setSaving(false);
    if (result.ok) onChanged?.(item.id, result.data.status);
    else setError(result.error);
  }

  return (
    <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
      <div role="group" aria-label={`「${item.text}」的處理狀態`} className="flex border border-ink/25 text-xs">
        {STATUSES.map((status) => {
          const current = item.status === status;
          const allowed = current || canTransition(item.status, status);
          return (
            <button
              key={status}
              type="button"
              aria-pressed={current}
              disabled={!allowed}
              aria-disabled={saving || undefined}
              onClick={() => !current && !saving && change(status)}
              className={`px-2.5 py-1.5 transition-colors duration-150 not-first:border-l not-first:border-ink/25 disabled:cursor-not-allowed ${
                current ? "bg-ink text-sheet" : "text-ink-soft hover:bg-paper-deep disabled:opacity-35 disabled:hover:bg-transparent"
              }`}
            >
              <span aria-hidden className="mr-1">{STATUS_MARK[status]}</span>
              {STATUS_LABEL[status]}
            </button>
          );
        })}
      </div>
      {error && <span role="alert" className="text-xs text-stamp">{error.message}</span>}
    </div>
  );
}
