import { chromium } from "@playwright/test";
import fs from "node:fs";

const [bodyPath, outPath] = process.argv.slice(2);
const body = fs.readFileSync(bodyPath, "utf8");
const css = `
@page { size: A4; margin: 10mm 12mm; }
body { font: 8.7pt/1.45 "PingFang TC", "Noto Sans TC", sans-serif; color: #22242e; }
h1 { font: 700 17pt/1.2 "Songti TC", "Noto Serif TC", serif; margin: 0 0 4pt; border-bottom: 2px solid #22242e; padding-bottom: 4pt; }
h2 { font: 700 11.5pt "Songti TC", "Noto Serif TC", serif; margin: 7pt 0 2pt; color: #8a2a1f; }
p { margin: 3pt 0; } ul, ol { margin: 2pt 0; padding-left: 16pt; } li { margin: 1pt 0; }
blockquote { margin: 4pt 0; padding: 4pt 8pt; background: #f3efe6; border: 1px solid #ddd3bf; }
blockquote p { margin: 0; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0; font-size: 8.2pt; }
th, td { border: 1px solid #cfc7b5; padding: 2.5pt 5pt; vertical-align: top; text-align: left; }
th { background: #f3efe6; } td:first-child { min-width: 4.2em; }
a { color: inherit; text-decoration: none; word-break: break-all; }
h2:last-of-type ~ ol, h2:last-of-type ~ p { font-size: 8pt; }`;
const html = `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><style>${css}</style><body>${body}</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent(html);
  await page.pdf({ path: outPath, format: "A4", printBackground: true });
} finally {
  await browser.close();
}
