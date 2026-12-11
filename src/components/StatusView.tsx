import type { AppError } from "@/domain/types";

export function Loading({ label = "翻找工單中…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-12 text-pencil">
      <span className="size-2 animate-pulse rounded-full bg-pencil" />
      <span className="font-mono text-sm">{label}</span>
    </div>
  );
}

export function ErrorBox({ error, onRetry }: { error: AppError; onRetry?: () => void }) {
  return (
    <div role="alert" className="border border-stamp/40 bg-stamp-wash px-4 py-3 text-stamp">
      <p className="font-medium">{error.message}</p>
      {error.fields && (
        <ul className="mt-1 list-inside list-disc text-sm">
          {Object.entries(error.fields).map(([field, messages]) => (
            <li key={field}>{messages.join("、")}</li>
          ))}
        </ul>
      )}
      {onRetry && (
        <button onClick={onRetry} className="mt-2 text-sm font-medium underline underline-offset-4">
          再試一次
        </button>
      )}
    </div>
  );
}
