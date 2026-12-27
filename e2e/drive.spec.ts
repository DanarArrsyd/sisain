import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { connectButton, googleReplies, loginAs, loginButton } from "./helpers";

const emailFor = (info: TestInfo, name: string) => `${name}-${info.project.name}-${info.repeatEachIndex}-${info.retry}@example.test`;

async function login(page: Page, email: string) {
  await loginAs(page.context(), email);
  await page.goto("/app");
  await loginButton(page).click();
  await expect(connectButton(page)).toBeVisible();
}

test("menghubungkan Drive, tetap tersambung setelah login ulang", async ({ page }, info) => {
  await login(page, emailFor(info, "hubung"));
  await expect(page.getByText("Keuangan Danar", { exact: true })).toBeVisible();
  await connectButton(page).click();
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
  await expect(page).toHaveURL("/app/akun");
  await expect(page.getByRole("link", { name: "Hubungkan Google Drive" })).toHaveCount(0);

  await page.getByRole("button", { name: "Keluar" }).click();
  await loginButton(page).click();
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
});

test("batal, akun berbeda, dan izin yang tidak dicentang tidak menyimpan koneksi", async ({ page, context }, info) => {
  await login(page, emailFor(info, "gagal"));
  for (const [mode, message] of [
    ["batal", "Izin dibatalkan."],
    ["akun-beda", "Akun Google berbeda dengan akun login."],
    ["tanpa-izin", "Izin Google Drive belum dicentang."],
  ] as const) {
    await googleReplies(context, mode);
    await connectButton(page).click();
    await expect(page.getByText(message)).toBeVisible();
  }
  await page.goto("/app/akun");
  await expect(page.getByText("Belum tersambung")).toBeVisible();
});

test("koneksi satu akun tidak terlihat di akun lain", async ({ browser }, info) => {
  const [a, b] = await Promise.all([browser.newContext(), browser.newContext()]);
  const [pageA, pageB] = await Promise.all([a.newPage(), b.newPage()]);
  await login(pageA, emailFor(info, "satu"));
  await login(pageB, emailFor(info, "dua"));
  await connectButton(pageA).click();
  await expect(pageA.getByText("Tersambung", { exact: true })).toBeVisible();
  await pageB.goto("/app/akun");
  await expect(pageB.getByText("Belum tersambung")).toBeVisible();
  await Promise.all([a.close(), b.close()]);
});

test("callback dengan state palsu dan tanpa login ditolak", async ({ page, request }, info) => {
  await login(page, emailFor(info, "palsu"));
  await page.goto("/api/google/callback?code=x&state=palsu");
  await expect(page.getByText("Google Drive belum terhubung.")).toBeVisible();

  const connect = await request.post("/api/google/connect", { headers: { origin: "http://localhost:3100" }, maxRedirects: 0 });
  expect(connect.headers().location).toBe("http://localhost:3100/app");
  await page.context().clearCookies();
  await page.goto("/app/akun");
  await expect(loginButton(page)).toBeVisible();
});

test("tidak ada token yang sampai ke browser, dan layar tidak melebar", async ({ page, context }, info) => {
  await login(page, emailFor(info, "bocor"));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath("hubungkan.png"), fullPage: true });
  await connectButton(page).click();
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.screenshot({ path: info.outputPath("akun.png"), fullPage: true });
  expect(await page.content()).not.toContain("refresh-");
  expect((await context.cookies()).map(({ name, value }) => `${name}=${value}`).join()).not.toMatch(/refresh-sub|google-oauth/);
});
