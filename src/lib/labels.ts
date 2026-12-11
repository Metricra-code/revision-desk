import type { ItemStatus, RoundScope } from "@/domain/types";

export const STATUS_LABEL: Record<ItemStatus, string> = { todo: "待處理", doing: "處理中", done: "已完成" };

export const STATUS_MARK: Record<ItemStatus, string> = { todo: "○", doing: "◐", done: "●" };

export const STATUS_STYLE: Record<ItemStatus, string> = {
  todo: "text-ink-soft",
  doing: "text-ink bg-marker/70",
  done: "text-done",
};

export const SCOPE_LABEL: Record<RoundScope, string> = { included: "合約內", extra: "超出合約・需報價" };

export const formatRoundNo = (n: number) => `No.${String(n).padStart(2, "0")}`;
