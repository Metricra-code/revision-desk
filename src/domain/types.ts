export type ItemStatus = "todo" | "doing" | "done";

export type RoundScope = "included" | "extra";

export type SplitSource = "ai" | "rules" | "rules-fallback";

export type Viewer =
  | { role: "studio"; userId: string; name: string }
  | { role: "client"; userId: string; clientId: string; name: string };

export interface RevisionItem {
  readonly id: string;
  readonly text: string;
  readonly status: ItemStatus;
}

export interface RevisionRound {
  readonly id: string;
  readonly projectId: string;
  readonly number: number;
  readonly scope: RoundScope;
  readonly items: readonly RevisionItem[];
  readonly submittedAt: string;
  readonly idempotencyKey: string;
}

export type PublicRound = Omit<RevisionRound, "idempotencyKey">;

export interface Project {
  readonly id: string;
  readonly name: string;
  readonly clientId: string;
  readonly includedRounds: number;
}

export interface ProjectSummary extends Project {
  readonly roundsUsed: number;
  readonly openItems: number;
}

export interface ProjectDetail {
  readonly project: Project;
  readonly rounds: readonly PublicRound[];
  readonly nextRoundScope: RoundScope;
}

export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "INVALID_TRANSITION"
  | "LIMIT_REACHED"
  | "CONFLICT"
  | "NETWORK"
  | "INTERNAL";

export interface AppError {
  readonly code: ErrorCode;
  readonly message: string;
  readonly fields?: Record<string, string[]>;
}

export type Result<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: AppError };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const fail = <T = never>(
  code: ErrorCode,
  message: string,
  fields?: AppError["fields"],
): Result<T> => ({ ok: false, error: { code, message, fields } });
