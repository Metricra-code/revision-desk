import type { Project, RevisionRound } from "@/domain/types";

export interface DemoUser {
  readonly id: string;
  readonly name: string;
  readonly role: "studio" | "client";
  readonly clientId?: string;
}

export interface Db {
  readonly projects: readonly Project[];
  readonly rounds: readonly RevisionRound[];
}

export const DEMO_USERS: readonly DemoUser[] = [
  { id: "u-studio", name: "彩虹工作室（PM 小美）", role: "studio" },
  { id: "u-client-a", name: "客戶 A：晨光咖啡", role: "client", clientId: "c-a" },
  { id: "u-client-b", name: "客戶 B：森林花店", role: "client", clientId: "c-b" },
];

function seed(): Db {
  return {
    projects: [
      { id: "p-cafe", name: "晨光咖啡 品牌官網", clientId: "c-a", includedRounds: 3 },
      { id: "p-cafe-menu", name: "晨光咖啡 菜單設計", clientId: "c-a", includedRounds: 2 },
      { id: "p-florist", name: "森林花店 電商首頁", clientId: "c-b", includedRounds: 3 },
    ],
    rounds: [
      {
        id: "r-seed-1",
        projectId: "p-cafe",
        number: 1,
        scope: "included",
        submittedAt: "2026-12-01T10:00:00.000Z",
        idempotencyKey: "seed-1",
        items: [
          { id: "i-seed-1", text: "Logo 放大一點，手機版看不清楚", status: "done" },
          { id: "i-seed-2", text: "首頁主視覺換成冬季新品照片", status: "doing" },
        ],
      },
      {
        id: "r-seed-2",
        projectId: "p-cafe-menu",
        number: 1,
        scope: "included",
        submittedAt: "2026-12-02T10:00:00.000Z",
        idempotencyKey: "seed-2",
        items: [{ id: "i-seed-3", text: "價格字體改粗體", status: "todo" }],
      },
      {
        id: "r-seed-3",
        projectId: "p-cafe-menu",
        number: 2,
        scope: "included",
        submittedAt: "2026-12-05T10:00:00.000Z",
        idempotencyKey: "seed-3",
        items: [{ id: "i-seed-4", text: "飲品分類順序調整", status: "todo" }],
      },
    ],
  };
}

const globalForDb = globalThis as unknown as { __revisionDeskDb?: Db };

export function getDb(): Db {
  globalForDb.__revisionDeskDb ??= seed();
  return globalForDb.__revisionDeskDb;
}

export function setDb(next: Db): void {
  globalForDb.__revisionDeskDb = next;
}

export function resetDb(): void {
  globalForDb.__revisionDeskDb = seed();
}
