import type { ItemStatus, PublicRound } from "@/domain/types";
import { STATUS_LABEL, STATUS_MARK, STATUS_STYLE, formatRoundNo } from "@/lib/labels";
import { ItemStatusControl } from "./ItemStatusControl";
import { Stamp } from "./Stamp";

interface Props {
  rounds: readonly PublicRound[];
  canEditStatus: boolean;
  onStatusChanged?: (itemId: string, status: ItemStatus) => void;
}

const dateFormat = new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium", timeStyle: "short" });

export function RoundList({ rounds, canEditStatus, onStatusChanged }: Props) {
  if (rounds.length === 0) {
    return (
      <p className="border border-dashed border-rule px-5 py-8 text-ink-soft">
        還沒有任何修改單。客戶送出第一張後，會依序疊在這裡。
      </p>
    );
  }
  return (
    <ol className="flex flex-col gap-6">
      {rounds.toReversed().map((round, index) => (
        <li key={round.id} className={`sheet perforated relative px-5 pt-4 sm:px-6 ${index === 0 ? "slip-in" : ""}`}>
          <div className="flex items-start justify-between gap-4 border-b border-dashed border-rule pb-3">
            <div>
              <p className="font-mono text-2xl font-bold tracking-wide">{formatRoundNo(round.number)}</p>
              <time className="font-mono text-xs text-pencil">{dateFormat.format(new Date(round.submittedAt))}</time>
            </div>
            {round.scope === "extra" ? (
              <Stamp className="mt-1">超出合約・需報價</Stamp>
            ) : (
              <span className="mt-1 text-xs tracking-widest text-pencil">合約內</span>
            )}
          </div>
          <ul className="divide-y divide-rule/70">
            {round.items.map((item, itemIndex) => (
              <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex flex-1 items-baseline gap-3">
                  <span className="w-6 shrink-0 font-mono text-xs text-pencil">{String(itemIndex + 1).padStart(2, "0")}</span>
                  <span className={`flex-1 break-words font-hand text-lg leading-snug ${item.status === "done" ? "text-ink-soft line-through decoration-done/60" : ""}`}>
                    {item.text}
                  </span>
                </div>
                {canEditStatus ? (
                  <div className="max-sm:ml-9"><ItemStatusControl item={item} onChanged={onStatusChanged} /></div>
                ) : (
                  <span className={`shrink-0 self-start px-1.5 text-sm max-sm:ml-9 sm:self-auto ${STATUS_STYLE[item.status]}`}>
                    <span aria-hidden className="mr-1">{STATUS_MARK[item.status]}</span>
                    {STATUS_LABEL[item.status]}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
