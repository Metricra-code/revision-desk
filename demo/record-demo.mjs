import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE_URL = process.env.DEMO_BASE_URL ?? "http://localhost:3200";
const OUT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REHEARSAL = process.argv.includes("--rehearse");
const SIZE = { width: 1280, height: 720 };

async function injectOverlays(page) {
  await page.evaluate(() => {
    if (!document.getElementById("demo-cursor")) {
      const cursor = document.createElement("div");
      cursor.id = "demo-cursor";
      cursor.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M5 3L19 12L12 13L9 20L5 3Z" fill="white" stroke="black" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      cursor.style.cssText = "position:fixed;z-index:999999;pointer-events:none;width:24px;height:24px;left:640px;top:360px;filter:drop-shadow(1px 1px 2px rgba(0,0,0,.35))";
      document.body.appendChild(cursor);
      document.addEventListener("mousemove", (e) => {
        cursor.style.left = `${e.clientX}px`;
        cursor.style.top = `${e.clientY}px`;
      });
    }
    if (!document.getElementById("demo-subtitle")) {
      const bar = document.createElement("div");
      bar.id = "demo-subtitle";
      bar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:999998;text-align:center;padding:14px 24px;background:rgba(20,22,40,.82);color:#fff;font:500 19px/1.5 "PingFang TC",sans-serif;letter-spacing:.5px;pointer-events:none;transition:opacity .3s;opacity:0';
      document.body.appendChild(bar);
    }
  });
}

async function say(page, text, hold = 2200) {
  await page.evaluate((t) => {
    const bar = document.getElementById("demo-subtitle");
    bar.textContent = t;
    bar.style.opacity = t ? "1" : "0";
  }, text);
  await page.waitForTimeout(hold);
}

async function go(page, url) {
  await page.goto(`${BASE_URL}${url}`);
  await page.waitForLoadState("networkidle");
  await injectOverlays(page);
}

async function moveTo(page, locator, label) {
  await locator.waitFor({ state: "visible", timeout: 8000 }).catch(() => {
    throw new Error(`not visible: ${label}`);
  });
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  if (!box) throw new Error(`no bounding box: ${label}`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 14 });
  await page.waitForTimeout(350);
}

async function click(page, locator, label, after = 1200) {
  await moveTo(page, locator, label);
  await locator.click();
  await page.waitForTimeout(after);
}

async function typeInto(page, locator, text, label) {
  await click(page, locator, label, 300);
  await locator.fill("");
  await locator.pressSequentially(text, { delay: 70 });
  await page.waitForTimeout(600);
}

async function login(page, account) {
  await go(page, "/login");
  await click(page, page.getByRole("button", { name: account }), `login ${account}`, 2000);
  await injectOverlays(page);
}

async function openProject(page, name) {
  await click(page, page.getByRole("link", { name: new RegExp(name) }), `open ${name}`, 1800);
  await injectOverlays(page);
}

async function logout(page) {
  await click(page, page.getByRole("button", { name: "登出" }), "logout", 1500);
}

async function story(page) {
  await go(page, "/login");
  await say(page, "修改單收件匣：把客戶散在 LINE 的修改需求，整理成有編號、算得出次數的修改單", 4200);
  await say(page, "示範帳號免密碼。先以客戶「晨光咖啡」登入", 2200);
  await login(page, /晨光咖啡/);

  await say(page, "專案列表：格子表示合約修改輪次的使用情形", 2600);
  await moveTo(page, page.getByRole("img").first(), "round meter");
  await page.waitForTimeout(1200);
  await openProject(page, "晨光咖啡 品牌官網");

  await say(page, "Step 1｜貼上 LINE 對話（這裡用範例），一鍵整理成修改清單", 1800);
  await click(page, page.getByRole("button", { name: "填入範例對話" }), "fill example", 1500);
  await click(page, page.getByRole("button", { name: "整理成修改清單" }), "split", 2200);
  await say(page, "自動去掉時間、人名、編號，拆成 4 項。沒有 AI 金鑰時改用規則式拆解", 3200);

  await say(page, "Step 2｜異常操作：把第 1 項改成只剩一個字再送出", 1500);
  const first = page.getByRole("textbox", { name: "第 1 項修改" });
  await typeInto(page, first, "x", "item 1");
  await click(page, page.getByRole("button", { name: /送出 \d+ 項修改/ }), "submit invalid", 1800);
  await say(page, "前端擋下並說明原因（後端也會用 zod 再驗證一次）", 2800);

  await say(page, "修正內容後重新送出", 1200);
  await typeInto(page, first, "Logo 再大一點，手機上看不清楚", "item 1 fix");
  await click(page, page.getByRole("button", { name: /送出 \d+ 項修改/ }), "submit", 2200);
  await say(page, "成功建立 No.02，排在修改紀錄最上方，每項都是「待處理」", 1500);
  await page.evaluate(() => document.getElementById("history-heading")?.scrollIntoView({ behavior: "smooth" }));
  await page.waitForTimeout(2600);

  await say(page, "Step 3｜另一個專案的合約輪次已經用完", 1200);
  await go(page, "/projects/p-cafe-menu");
  await page.waitForTimeout(1200);
  await say(page, "下一張單自動蓋上「超出合約・需報價」章", 3000);
  await click(page, page.getByRole("button", { name: "＋ 手動新增一項" }), "add manual", 600);
  await typeInto(page, page.getByRole("textbox", { name: "第 1 項修改" }), "整份菜單改成直式排版", "manual item");
  await click(page, page.getByRole("button", { name: /送出 \d+ 項修改/ }), "submit extra", 2200);
  await page.evaluate(() => document.getElementById("history-heading")?.scrollIntoView({ behavior: "smooth" }));
  await say(page, "送出的 No.03 帶著印章，工作室一眼就知道要先報價", 3200);

  await say(page, "Step 4｜資安：換成客戶「森林花店」登入", 1200);
  await logout(page);
  await login(page, /森林花店/);
  await say(page, "列表只看得到自己的專案。直接改網址偷看晨光咖啡的專案…", 2400);
  await go(page, "/projects/p-cafe");
  await page.waitForTimeout(800);
  await say(page, "伺服器端檢查歸屬，回應和「不存在」完全相同，不洩漏專案是否存在", 3600);

  await say(page, "Step 5｜工作室登入，更新處理狀態", 1200);
  await go(page, "/login");
  await login(page, /彩虹工作室/);
  await openProject(page, "晨光咖啡 品牌官網");
  const doing = page.getByRole("group", { name: "「首頁主視覺換成冬季新品照片」的處理狀態" });
  await moveTo(page, doing, "status group");
  await say(page, "把「處理中」的項目標成已完成", 1000);
  await click(page, doing.getByRole("button", { name: /已完成/ }), "mark done", 1800);
  const done = page.getByRole("group", { name: "「Logo 放大一點，手機版看不清楚」的處理狀態" });
  await moveTo(page, done.getByRole("button", { name: /待處理/ }), "disabled todo");
  await say(page, "狀態流轉用規則表控管：已完成不能直接退回待處理（後端同樣檢查）", 3600);

  await say(page, "以上流程皆有 32 項單元／API 測試與 6 項 Playwright 測試覆蓋", 3200);
  await say(page, "", 800);
}

async function rehearse(page) {
  const checks = [];
  const origWait = page.waitForTimeout.bind(page);
  page.waitForTimeout = (ms) => origWait(Math.min(ms, 150));
  await story(page);
  checks.push("all steps resolved");
  console.log("REHEARSAL PASSED:", checks.join(", "));
}

const browser = await chromium.launch({ headless: true });
try {
  if (REHEARSAL) {
    const context = await browser.newContext({ viewport: SIZE, locale: "zh-TW" });
    await rehearse(await context.newPage());
    await context.close();
  } else {
    const context = await browser.newContext({
      viewport: SIZE,
      locale: "zh-TW",
      recordVideo: { dir: OUT_DIR, size: SIZE },
    });
    const page = await context.newPage();
    let failed = null;
    try {
      await story(page);
    } catch (error) {
      failed = error;
    }
    await context.close();
    const src = await page.video().path();
    const dest = path.join(OUT_DIR, "revision-desk-demo.webm");
    fs.renameSync(src, dest);
    if (failed) throw failed;
    console.log("Video saved:", dest);
  }
} finally {
  await browser.close();
}
