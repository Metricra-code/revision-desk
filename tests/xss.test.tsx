import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RoundList } from "@/components/RoundList";
import type { RevisionRound } from "@/domain/types";

const payload = '<img src=x onerror="alert(1)">';

const round: RevisionRound = {
  id: "r1",
  projectId: "p1",
  number: 1,
  scope: "included",
  submittedAt: "2026-12-01T00:00:00.000Z",
  idempotencyKey: "k1",
  items: [{ id: "i1", text: payload, status: "todo" }],
};

describe("XSS", () => {
  it.each([false, true])("修改內容以跳脫後的文字顯示，不會變成 HTML 元素（工作室視角：%s）", (canEditStatus) => {
    const html = renderToStaticMarkup(<RoundList rounds={[round]} canEditStatus={canEditStatus} />);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=");
  });
});
