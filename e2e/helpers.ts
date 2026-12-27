import { expect, type BrowserContext, type Page, type TestInfo } from "@playwright/test";

const setFake = (context: BrowserContext, name: string, value: string) =>
  context.addCookies([{ name, value: encodeURIComponent(value), domain: "127.0.0.1", path: "/" }]);

export const loginAs = (context: BrowserContext, email: string) => setFake(context, "login", email);
export const googleReplies = (context: BrowserContext, mode: string) => setFake(context, "drive", mode);

export const loginButton = (page: Page) => page.getByRole("button", { name: "Lanjutkan dengan Google" });
export const connectButton = (page: Page) => page.getByRole("button", { name: "Hubungkan Google Drive" });

/** Unik di setiap putaran, supaya sisa data dari test sebelumnya tidak ikut terbaca. */
export const emailFor = (info: TestInfo, name: string) =>
  `${name}-${info.project.name}-${info.repeatEachIndex}-${info.retry}@example.test`;

export async function login(page: Page, email: string) {
  await loginAs(page.context(), email);
  await page.goto("/app");
  await loginButton(page).click();
  await expect(connectButton(page)).toBeVisible();
}

export async function finishSetup(page: Page) {
  await expect(page.getByRole("heading", { name: "Sheet sudah jadi" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("link", { name: "Akun Google" }).click();
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
}
