"use client";

import { useState } from "react";
import type { AppError, PublicRound, RoundScope, SplitSource } from "@/domain/types";
import { MAX_ITEMS, MAX_ITEM_LENGTH, MAX_SPLIT_INPUT } from "@/domain/split";
import { apiFetch } from "@/lib/api";
import { formatRoundNo } from "@/lib/labels";
import { Stamp } from "./Stamp";
import { ErrorBox } from "./StatusView";

type Phase = "editing" | "splitting" | "submitting";

interface DraftItem {
  readonly key: string;
  readonly text: string;
}

const SOURCE_NOTE: Record<SplitSource, string> = {
  ai: "由 AI 整理，請確認內容後再送出",
  rules: "示範模式：未設定 AI 金鑰，使用規則式拆解",
  "rules-fallback": "AI 暫時無法使用，已改用規則式拆解",
};

const EXAMPLE = `下午 3:21 王店長 Logo 再大一點，手機上看不清楚
下午 3:22 王店長 另外首頁的背景可以換成米色嗎
下午 3:25 王店長 1. 營業時間改成 8:00-18:00
2. 菜單頁加上素食標示`;

const toDraft = (text: string): DraftItem => ({ key: crypto.randomUUID(), text });

function validateDraft(items: readonly DraftItem[]): string | null {
  const filled = items.filter((item) => item.text.trim());
  if (filled.length === 0) return "至少需要一項修改";
  if (filled.length > MAX_ITEMS) return `最多 ${MAX_ITEMS} 項`;
  if (filled.some((item) => item.text.trim().length < 2)) return "每一項至少 2 個字";
  if (filled.some((item) => item.text.trim().length > MAX_ITEM_LENGTH)) return `每一項最多 ${MAX_ITEM_LENGTH} 字`;
  return null;
}

interface Props {
  projectId: string;
  nextRoundNumber: number;
  nextRoundScope: RoundScope;
  onSubmitted: (round: PublicRound) => void;
}

export function SubmitRoundForm({ projectId, nextRoundNumber, nextRoundScope, onSubmitted }: Props) {
  const [rawText, setRawText] = useState("");
  const [items, setItems] = useState<readonly DraftItem[]>([]);
  const [phase, setPhase] = useState<Phase>("editing");
  const [source, setSource] = useState<SplitSource | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const [announcement, setAnnouncement] = useState("");

  // 內容一改就換新的 idempotency key：重送同一份內容才算「同一張單」，改過的內容是新的一張
  const changeItems = (update: (prev: readonly DraftItem[]) => readonly DraftItem[]) => {
    setItems(update);
    setIdempotencyKey(crypto.randomUUID());
  };
  const filledItems = items.map((item) => item.text.trim()).filter(Boolean);

  async function split() {
    setPhase("splitting");
    setError(null);
    const result = await apiFetch<{ items: string[]; source: SplitSource }>("/api/split", {
      method: "POST",
      body: { text: rawText },
    });
    setPhase("editing");
    if (!result.ok) return setError(result.error);
    changeItems((prev) => {
      const existing = new Set(prev.map((item) => item.text.trim()));
      const added = result.data.items.filter((text) => !existing.has(text)).map(toDraft);
      setAnnouncement(`整理出 ${added.length} 項，加在清單最後`);
      return [...prev, ...added];
    });
    setSource(result.data.source);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const problem = validateDraft(items);
    if (problem) return setError({ code: "VALIDATION", message: problem });
    setPhase("submitting");
    setError(null);
    const result = await apiFetch<PublicRound>(`/api/projects/${projectId}/rounds`, {
      method: "POST",
      body: { idempotencyKey, items: filledItems },
    });
    setPhase("editing");
    if (!result.ok) return setError(result.error);
    setRawText("");
    setItems([]);
    setSource(null);
    setIdempotencyKey(crypto.randomUUID());
    setAnnouncement(`已送出 ${formatRoundNo(result.data.number)}，共 ${result.data.items.length} 項`);
    onSubmitted(result.data);
  }

  const updateItem = (key: string, text: string) =>
    changeItems((prev) => prev.map((item) => (item.key === key ? { ...item, text } : item)));
  const removeItem = (key: string) => changeItems((prev) => prev.filter((item) => item.key !== key));
  const busy = phase !== "editing";

  return (
    <form onSubmit={submit} className="sheet relative flex flex-col gap-5 px-5 py-5 sm:px-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] text-pencil">填寫新的修改單</p>
          <p className="font-mono text-2xl font-bold tracking-wide">{formatRoundNo(nextRoundNumber)}</p>
        </div>
        {nextRoundScope === "extra" ? (
          <Stamp className="mt-1">超出合約・需報價</Stamp>
        ) : (
          <span className="mt-1 text-xs tracking-widest text-pencil">合約內</span>
        )}
      </div>

      {nextRoundScope === "extra" && (
        <p className="bg-stamp-wash px-4 py-3 text-sm text-stamp">
          合約內的修改次數已經用完。這張單會標示為額外修改，工作室會另外報價。
        </p>
      )}

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium">貼上 LINE 對話，或直接寫下想改的地方</span>
        <textarea
          value={rawText}
          onChange={(event) => setRawText(event.target.value)}
          rows={4}
          maxLength={MAX_SPLIT_INPUT}
          placeholder="Logo 再大一點，另外首頁背景換成米色"
          className="ruled resize-y border-y border-rule bg-transparent px-1 font-hand text-lg placeholder:text-pencil/70"
        />
      </label>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          onClick={split}
          disabled={busy || !rawText.trim()}
          className="bg-ink px-4 py-2 text-sm font-medium text-sheet transition-opacity hover:opacity-90 disabled:opacity-35"
        >
          {phase === "splitting" ? "整理中…" : "整理成修改清單"}
        </button>
        <button type="button" onClick={() => setRawText(EXAMPLE)} disabled={busy} className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          填入範例對話
        </button>
        <button type="button" onClick={() => changeItems((prev) => [...prev, toDraft("")])} disabled={busy} className="text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
          ＋ 手動新增一項
        </button>
      </div>

      {source && <p className="-mt-2 font-mono text-xs text-pencil">{SOURCE_NOTE[source]}</p>}

      {items.length > 0 && (
        <ol className="flex flex-col border-t border-dashed border-rule" aria-label="待送出的修改項目">
          {items.map((item, index) => (
            <li key={item.key} className="slip-in flex items-center gap-3 border-b border-rule/70">
              <span className="w-6 shrink-0 font-mono text-xs text-pencil">{String(index + 1).padStart(2, "0")}</span>
              <input
                value={item.text}
                onChange={(event) => updateItem(item.key, event.target.value)}
                aria-label={`第 ${index + 1} 項修改`}
                readOnly={phase === "splitting"}
                className="min-w-0 flex-1 bg-transparent py-2.5 font-hand text-lg focus:bg-paper-deep/60"
              />
              <button
                type="button"
                onClick={() => removeItem(item.key)}
                aria-label={`刪除第 ${index + 1} 項`}
                className="px-2 py-1 text-pencil transition-colors hover:text-stamp"
              >
                ✕
              </button>
            </li>
          ))}
        </ol>
      )}

      <p role="status" aria-live="polite" className="sr-only">{announcement}</p>

      {error && <ErrorBox error={error} />}

      <div className="flex items-center justify-between gap-4 border-t border-ink/15 pt-4">
        <span className="hidden text-xs text-pencil sm:inline">送出後就無法修改，請確認每一項都說得清楚。</span>
        <button
          type="submit"
          disabled={busy || filledItems.length === 0}
          className="w-full bg-ink px-5 py-2.5 font-medium text-sheet transition-opacity hover:opacity-90 disabled:opacity-35 sm:w-auto"
        >
          {phase === "submitting" ? "送出中…" : `送出 ${filledItems.length} 項修改`}
        </button>
      </div>
    </form>
  );
}
