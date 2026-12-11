import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { PATCH as patchItem } from "@/app/api/items/[id]/route";
import { GET as getProject } from "@/app/api/projects/[id]/route";
import { POST as postRound } from "@/app/api/projects/[id]/rounds/route";
import { GET as listProjects } from "@/app/api/projects/route";
import { resetDb } from "@/server/store";
import { BASE, login, makeRequest, params } from "./helpers";

beforeEach(() => resetDb());

const submit = (sessionId: string, projectId: string, body: unknown, headers?: Record<string, string>) =>
  postRound(
    makeRequest(`/api/projects/${projectId}/rounds`, { method: "POST", sessionId, body, headers }),
    params({ id: projectId }),
  );

describe("驗證與越權", () => {
  it("未登入呼叫 API 回 401", async () => {
    const res = await listProjects(makeRequest("/api/projects"));
    expect(res.status).toBe(401);
  });

  it("偽造的 session 也回 401", async () => {
    const res = await listProjects(makeRequest("/api/projects", { sessionId: "forged" }));
    expect(res.status).toBe(401);
  });

  it("客戶 B 讀不到客戶 A 的專案，且回應和不存在的專案一樣（IDOR）", async () => {
    const clientB = login("u-client-b");
    const stolen = await getProject(makeRequest("/api/projects/p-cafe", { sessionId: clientB }), params({ id: "p-cafe" }));
    const missing = await getProject(makeRequest("/api/projects/nope", { sessionId: clientB }), params({ id: "nope" }));
    expect(stolen.status).toBe(404);
    expect(await stolen.json()).toEqual(await missing.json());
  });

  it("客戶列表只看到自己的專案", async () => {
    const res = await listProjects(makeRequest("/api/projects", { sessionId: login("u-client-b") }));
    const { data } = await res.json();
    expect(data.map((p: { id: string }) => p.id)).toEqual(["p-florist"]);
  });

  it("客戶 B 不能替客戶 A 的專案送修改", async () => {
    const res = await submit(login("u-client-b"), "p-cafe", { idempotencyKey: randomUUID(), items: ["偷改"] });
    expect(res.status).toBe(404);
  });

  it("客戶不能自己把項目改成已完成，只有工作室可以", async () => {
    const asClient = await patchItem(
      makeRequest("/api/items/i-seed-2", { method: "PATCH", sessionId: login("u-client-a"), body: { status: "done" } }),
      params({ id: "i-seed-2" }),
    );
    expect(asClient.status).toBe(403);

    const asStudio = await patchItem(
      makeRequest("/api/items/i-seed-2", { method: "PATCH", sessionId: login("u-studio"), body: { status: "done" } }),
      params({ id: "i-seed-2" }),
    );
    expect(asStudio.status).toBe(200);
  });

  it("跨站來源的寫入請求被擋下（CSRF）", async () => {
    const res = await submit(
      login("u-client-a"),
      "p-cafe",
      { idempotencyKey: randomUUID(), items: ["Logo 換色"] },
      { origin: "https://evil.example" },
    );
    expect(res.status).toBe(403);
  });

  it("同源請求可以通過", async () => {
    const res = await submit(
      login("u-client-a"),
      "p-cafe",
      { idempotencyKey: randomUUID(), items: ["Logo 換色"] },
      { origin: BASE },
    );
    expect(res.status).toBe(201);
  });
});

describe("輸入驗證與業務規則", () => {
  it("空清單、過長項目與錯誤格式回 400 並指出欄位", async () => {
    const res = await submit(login("u-client-a"), "p-cafe", { idempotencyKey: "not-a-uuid", items: ["x".repeat(201)] });
    expect(res.status).toBe(400);
    const { error } = await res.json();
    expect(Object.keys(error.fields).sort()).toEqual(["idempotencyKey", "items.0"]);
  });

  it("壞掉的 JSON 回 400 而不是 500", async () => {
    const req = makeRequest("/api/projects/p-cafe/rounds", {
      method: "POST",
      sessionId: login("u-client-a"),
      headers: { "content-type": "application/json" },
      rawBody: "{oops",
    });
    const res = await postRound(req, params({ id: "p-cafe" }));
    expect(res.status).toBe(400);
  });

  it("重複送出同一張單（連點兩次）只會建立一輪", async () => {
    const clientA = login("u-client-a");
    const body = { idempotencyKey: randomUUID(), items: ["菜單加上素食標示"] };
    const first = await (await submit(clientA, "p-cafe", body)).json();
    const second = await (await submit(clientA, "p-cafe", body)).json();
    expect(second.data.id).toBe(first.data.id);

    const detail = await getProject(makeRequest("/api/projects/p-cafe", { sessionId: clientA }), params({ id: "p-cafe" }));
    expect((await detail.json()).data.rounds).toHaveLength(2);
  });

  it("同一個 idempotency key 帶不同內容回 409，且回應不外露 key", async () => {
    const clientA = login("u-client-a");
    const key = randomUUID();
    const first = await (await submit(clientA, "p-cafe", { idempotencyKey: key, items: ["原本的內容"] })).json();
    expect(first.data).not.toHaveProperty("idempotencyKey");
    const changed = await submit(clientA, "p-cafe", { idempotencyKey: key, items: ["改過的內容"] });
    expect(changed.status).toBe(409);
  });

  it("超過合約輪次的修改自動標成 extra", async () => {
    const clientA = login("u-client-a");
    const res = await submit(clientA, "p-cafe-menu", { idempotencyKey: randomUUID(), items: ["第三輪：換整體配色"] });
    expect((await res.json()).data.scope).toBe("extra");
  });

  it("使用者輸入的 HTML 原樣保存為文字，不被當成標記解析", async () => {
    const payload = '<img src=x onerror="alert(1)">';
    const res = await submit(login("u-client-a"), "p-cafe", { idempotencyKey: randomUUID(), items: [payload] });
    expect((await res.json()).data.items[0].text).toBe(payload);
  });
});

describe("簽章 session", () => {
  it("竄改 cookie 裡的使用者 ID 會被拒絕", async () => {
    const [, expiresAt, signature] = login("u-client-b").split(".");
    const forged = `u-studio.${expiresAt}.${signature}`;
    const res = await listProjects(makeRequest("/api/projects", { sessionId: forged }));
    expect(res.status).toBe(401);
  });

  it("過期的 session 會被拒絕", async () => {
    const { createSession, viewerFromSessionId } = await import("@/server/session");
    const token = createSession("u-client-a", Date.now() - 9 * 60 * 60 * 1000)!;
    expect(viewerFromSessionId(token)).toBeNull();
  });
});

describe("公開展示站的濫用防護", () => {
  it("沒有 Origin 也沒有 Sec-Fetch-Site 的寫入請求被擋下", async () => {
    const req = makeRequest("/api/projects/p-cafe/rounds", {
      method: "POST",
      sessionId: login("u-client-a"),
      body: { idempotencyKey: randomUUID(), items: ["Logo 換色"] },
    });
    req.headers.delete("origin");
    const res = await postRound(req, params({ id: "p-cafe" }));
    expect(res.status).toBe(403);
  });

  it("單一專案的修改單達上限後回 429", async () => {
    const clientB = login("u-client-b");
    const statuses: number[] = [];
    for (let i = 0; i < 21; i++) {
      statuses.push((await submit(clientB, "p-florist", { idempotencyKey: randomUUID(), items: [`第 ${i} 輪`] })).status);
    }
    expect(statuses.slice(0, 20).every((s) => s === 201)).toBe(true);
    expect(statuses[20]).toBe(429);
  });

  it("過大的請求內容被拒絕", async () => {
    const req = makeRequest("/api/projects/p-cafe/rounds", {
      method: "POST",
      sessionId: login("u-client-a"),
      rawBody: "{}",
      headers: { "content-length": String(64 * 1024) },
    });
    expect((await postRound(req, params({ id: "p-cafe" }))).status).toBe(400);
  });
});
