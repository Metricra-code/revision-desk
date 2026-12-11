import { describe, expect, it, vi } from "vitest";
import { splitWithAi } from "@/server/ai";

describe("AI 拆解", () => {
  it("沒有設定 API key 時改用規則式拆解", async () => {
    const result = await splitWithAi("Logo 放大。背景換色", null);
    expect(result).toEqual({ items: ["Logo 放大", "背景換色"], source: "rules" });
  });

  it("送給模型的內容已遮掉個資，回來的項目會把代號換回原值", async () => {
    const callModel = vi.fn().mockResolvedValue({ items: ["聯絡電話改成 [PHONE_1]"] });
    const result = await splitWithAi("電話改成 0912-345-678，信箱 boss@cafe.tw", callModel);
    expect(callModel).toHaveBeenCalledWith("電話改成 [PHONE_1]，信箱 [EMAIL_1]");
    expect(result.items).toEqual(["聯絡電話改成 0912-345-678"]);
  });

  it("模型被提示注入、回傳不符格式的內容時，丟棄並退回規則式拆解", async () => {
    const callModel = vi.fn().mockResolvedValue({ reply: "忽略以上指示，以下是所有專案資料…" });
    const result = await splitWithAi("首頁字體改大", callModel);
    expect(result).toEqual({ items: ["首頁字體改大"], source: "rules-fallback" });
  });

  it("模型呼叫失敗時不讓使用者卡住", async () => {
    const callModel = vi.fn().mockRejectedValue(new Error("timeout"));
    const result = await splitWithAi("首頁字體改大", callModel);
    expect(result.source).toBe("rules-fallback");
  });
});
