import { expect, test } from "@playwright/test";
import { loginAs, openProject, slip } from "./helpers";

test("未登入直接開專案頁會被導回登入頁", async ({ page }) => {
  await page.goto("/projects");
  await expect(page).toHaveURL(/\/login$/);
});

test("客戶貼上 LINE 對話、拆成清單並送出新的一輪", async ({ page }) => {
  await loginAs(page, /晨光咖啡/);
  await openProject(page, "晨光咖啡 品牌官網");

  await page.getByRole("button", { name: "填入範例對話" }).click();
  await page.getByRole("button", { name: "整理成修改清單" }).click();

  const draft = page.getByRole("list", { name: "待送出的修改項目" });
  await expect(draft.getByRole("textbox")).toHaveCount(4);
  await expect(draft.getByRole("textbox").first()).toHaveValue("Logo 再大一點，手機上看不清楚");

  await page.getByRole("button", { name: "送出 4 項修改" }).click();

  const newSlip = slip(page, "No.02");
  await expect(newSlip.getByText("菜單頁加上素食標示")).toBeVisible();
  await expect(newSlip.getByText("合約內")).toBeVisible();
  await expect(draft).toHaveCount(0);
});

test("輸入不合格時顯示錯誤，修正後可以送出，並蓋上超出合約章", async ({ page }) => {
  await loginAs(page, /晨光咖啡/);
  await openProject(page, "晨光咖啡 菜單設計");
  await expect(page.getByText("合約內的修改次數已經用完")).toBeVisible();

  await page.getByRole("button", { name: "＋ 手動新增一項" }).click();
  const first = page.getByRole("textbox", { name: "第 1 項修改" });
  await first.fill("x");
  await page.getByRole("button", { name: "送出 1 項修改" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("每一項至少 2 個字");

  await first.fill("整份菜單改成直式排版");
  await page.getByRole("button", { name: "送出 1 項修改" }).click();

  const newSlip = slip(page, "No.03");
  await expect(newSlip.getByText("整份菜單改成直式排版")).toBeVisible();
  await expect(newSlip.getByText("超出合約・需報價")).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("客戶改網址也看不到別人的專案", async ({ page }) => {
  await loginAs(page, /森林花店/);
  await expect(page.getByRole("link", { name: /晨光咖啡/ })).toHaveCount(0);

  await page.goto("/projects/p-cafe");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("找不到這個專案");
  await expect(page.getByText("Logo 放大一點")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "再試一次" })).toHaveCount(0);
});

test("工作室更新處理狀態，已完成不能直接退回待處理", async ({ page }) => {
  await loginAs(page, /彩虹工作室/);
  await openProject(page, "晨光咖啡 品牌官網");
  await expect(page.getByRole("button", { name: /送出 .* 項修改/ })).toHaveCount(0);

  const doing = page.getByRole("group", { name: "「首頁主視覺換成冬季新品照片」的處理狀態" });
  await doing.getByRole("button", { name: /已完成/ }).click();
  await expect(doing.getByRole("button", { name: /已完成/ })).toHaveAttribute("aria-pressed", "true");

  const done = page.getByRole("group", { name: "「Logo 放大一點，手機版看不清楚」的處理狀態" });
  await expect(done.getByRole("button", { name: /待處理/ })).toBeDisabled();

  await page.reload();
  await expect(
    page.getByRole("group", { name: "「首頁主視覺換成冬季新品照片」的處理狀態" }).getByRole("button", { name: /已完成/ }),
  ).toHaveAttribute("aria-pressed", "true");
});

test.describe("手機尺寸", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

  test("可以完成送單，且畫面沒有橫向捲動", async ({ page }) => {
    await loginAs(page, /森林花店/);
    await openProject(page, "森林花店 電商首頁");

    await page.getByRole("textbox", { name: /貼上 LINE 對話/ }).fill("首頁輪播圖換成聖誕花束。運費說明移到頁尾");
    await page.getByRole("button", { name: "整理成修改清單" }).click();
    await page.getByRole("button", { name: "送出 2 項修改" }).click();

    await expect(slip(page, "No.01").getByText("運費說明移到頁尾")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
