import { describe, expect, it } from "vitest";
import { redactPersonalData } from "@/domain/redact";
import { canTransition, classifyRound } from "@/domain/rules";
import { splitRevisionText } from "@/domain/split";

describe("修改輪次規則", () => {
  it("合約內的輪次標為 included，超過的標為 extra", () => {
    expect(classifyRound(3, 3)).toBe("included");
    expect(classifyRound(4, 3)).toBe("extra");
  });
});

describe("項目狀態流轉", () => {
  it("已完成的項目不能直接退回待處理", () => {
    expect(canTransition("done", "todo")).toBe(false);
    expect(canTransition("done", "doing")).toBe(true);
  });
});

describe("規則式拆解", () => {
  it("以時間開頭的一般句子不會被當成 LINE 匯出格式吃掉字", () => {
    expect(splitRevisionText("10:30 開幕活動的橫幅換成新圖")).toEqual(["10:30 開幕活動的橫幅換成新圖"]);
  });

  it("拆開 LINE 匯出格式、條列與連接詞，並去掉重複", () => {
    const text = [
      "下午 3:21 王小姐 Logo 再大一點，另外首頁背景換成米色",
      "1. 聯絡電話改成新號碼",
      "- 聯絡電話改成新號碼",
      "好",
    ].join("\n");
    expect(splitRevisionText(text)).toEqual([
      "Logo 再大一點",
      "首頁背景換成米色",
      "聯絡電話改成新號碼",
    ]);
  });
});

describe("個資遮罩", () => {
  it("送給 AI 前遮掉手機、市話、email 與身分證字號，之後可以換回原值", () => {
    const text = "請打 0912-345-678 或 02-2345-6789，寄到 amy@example.com，身分證 A123456789";
    const { text: redacted, restore } = redactPersonalData(text);
    expect(redacted).toBe("請打 [PHONE_1] 或 [PHONE_2]，寄到 [EMAIL_1]，身分證 [ID_1]");
    expect(restore("聯絡電話改成 [PHONE_2]")).toBe("聯絡電話改成 02-2345-6789");
  });

  it("不會把價格這類長數字誤判成電話", () => {
    expect(redactPersonalData("預算 100000000 元").text).toBe("預算 100000000 元");
  });
});
