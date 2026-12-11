import { randomUUID } from "node:crypto";
import { canSubmitRound, canTransition, canUpdateItemStatus, canViewProject, classifyRound } from "@/domain/rules";
import {
  fail,
  ok,
  type ItemStatus,
  type ProjectDetail,
  type ProjectSummary,
  type PublicRound,
  type Result,
  type RevisionItem,
  type RevisionRound,
  type Viewer,
} from "@/domain/types";
import { STATUS_LABEL } from "@/lib/labels";
import type { SubmitRoundInput } from "./schemas";
import { getDb, setDb } from "./store";

const PROJECT_NOT_FOUND = "找不到這個專案";
export const MAX_ROUNDS_PER_PROJECT = 20;
export const MAX_ROUNDS_TOTAL = 500;

function roundsOf(projectId: string): RevisionRound[] {
  return getDb()
    .rounds.filter((r) => r.projectId === projectId)
    .toSorted((a, b) => a.number - b.number);
}

function toPublicRound(round: RevisionRound): PublicRound {
  const { id, projectId, number, scope, items, submittedAt } = round;
  return { id, projectId, number, scope, items, submittedAt };
}

const sameItems = (round: RevisionRound, items: readonly string[]) =>
  round.items.length === items.length && round.items.every((item, i) => item.text === items[i]);

export function listProjects(viewer: Viewer): Result<ProjectSummary[]> {
  const summaries = getDb()
    .projects.filter((p) => canViewProject(viewer, p))
    .map((p) => {
      const rounds = roundsOf(p.id);
      const openItems = rounds.flatMap((r) => r.items).filter((i) => i.status !== "done").length;
      return { ...p, roundsUsed: rounds.length, openItems };
    });
  return ok(summaries);
}

export function getProjectDetail(viewer: Viewer, projectId: string): Result<ProjectDetail> {
  const project = getDb().projects.find((p) => p.id === projectId);
  // 無權限與不存在回同一個錯誤，避免洩漏其他客戶的專案是否存在
  if (!project || !canViewProject(viewer, project)) return fail("NOT_FOUND", PROJECT_NOT_FOUND);
  const rounds = roundsOf(projectId);
  return ok({
    project,
    rounds: rounds.map(toPublicRound),
    nextRoundScope: classifyRound(rounds.length + 1, project.includedRounds),
  });
}

export function submitRound(
  viewer: Viewer,
  projectId: string,
  input: SubmitRoundInput,
): Result<PublicRound> {
  const db = getDb();
  const project = db.projects.find((p) => p.id === projectId);
  if (!project || !canViewProject(viewer, project)) return fail("NOT_FOUND", PROJECT_NOT_FOUND);
  if (!canSubmitRound(viewer, project)) return fail("FORBIDDEN", "只有專案客戶可以送出修改需求");

  const existing = db.rounds.find(
    (r) => r.projectId === projectId && r.idempotencyKey === input.idempotencyKey,
  );
  if (existing) {
    return sameItems(existing, input.items)
      ? ok(toPublicRound(existing))
      : fail("CONFLICT", "這張修改單已經送出過，內容不同，請重新整理後再送");
  }

  const number = roundsOf(projectId).length + 1;
  if (number > MAX_ROUNDS_PER_PROJECT || db.rounds.length >= MAX_ROUNDS_TOTAL) {
    return fail("LIMIT_REACHED", "示範環境的修改單數量已達上限，請稍後再試");
  }
  const round: RevisionRound = {
    id: randomUUID(),
    projectId,
    number,
    scope: classifyRound(number, project.includedRounds),
    submittedAt: new Date().toISOString(),
    idempotencyKey: input.idempotencyKey,
    items: input.items.map((text) => ({ id: randomUUID(), text, status: "todo" })),
  };
  setDb({ ...db, rounds: [...db.rounds, round] });
  return ok(toPublicRound(round));
}

export function updateItemStatus(
  viewer: Viewer,
  itemId: string,
  status: ItemStatus,
): Result<RevisionItem> {
  if (!canUpdateItemStatus(viewer)) return fail("FORBIDDEN", "只有工作室可以更新處理狀態");
  const db = getDb();
  const round = db.rounds.find((r) => r.items.some((i) => i.id === itemId));
  const item = round?.items.find((i) => i.id === itemId);
  if (!round || !item) return fail("NOT_FOUND", "找不到這個修改項目");
  if (item.status === status) return ok(item);
  if (!canTransition(item.status, status)) {
    return fail("INVALID_TRANSITION", `無法從「${STATUS_LABEL[item.status]}」改成「${STATUS_LABEL[status]}」`);
  }

  const updated: RevisionItem = { ...item, status };
  const nextRound = { ...round, items: round.items.map((i) => (i.id === itemId ? updated : i)) };
  setDb({ ...db, rounds: db.rounds.map((r) => (r.id === round.id ? nextRound : r)) });
  return ok(updated);
}
