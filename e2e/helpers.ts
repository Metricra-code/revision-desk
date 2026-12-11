import { expect, type Page } from "@playwright/test";

export async function loginAs(page: Page, account: RegExp) {
  await page.goto("/login");
  await page.getByRole("button", { name: account }).click();
  await expect(page).toHaveURL(/\/projects$/);
}

export async function openProject(page: Page, name: string) {
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
}

export const slip = (page: Page, roundNo: string) =>
  page.getByRole("listitem").filter({ has: page.getByText(roundNo, { exact: true }) });
