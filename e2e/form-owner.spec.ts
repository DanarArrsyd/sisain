import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { connectButton, emailFor, expectHome, login, loginAs, loginButton, readySheet } from "./helpers";

const headers = { origin: "http://localhost:3100" };

/** Sesi berganti tanpa layar masuk di tab ini, jadi tab lama tidak sempat diberi tahu. */
async function switchSession(context: BrowserContext, email: string, baseURL: string | undefined) {
  const other = await context.browser()!.newContext({ baseURL });
  const page = await other.newPage();
  await loginAs(other, email);
  await page.goto("/app");
  await loginButton(page).click();
  await expect(loginButton(page)).toHaveCount(0);
  await context.addCookies(await other.cookies());
  return { page, close: () => other.close() };
}
async function logout(page: Page) {
  await page.goto("/app/akun");
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(page)).toBeVisible();
}

test("tab lama tidak memutuskan Drive atau mengganti zona waktu akun yang baru masuk", async ({ page, context, baseURL }, info) => {
  test.slow();
  const first = emailFor(info, "pemilik-lama");
  const second = emailFor(info, "pemilik-baru");
  await readySheet(page, second);
  await logout(page);
  await readySheet(page, first);

  for (const act of [
    async () => {
      await page.getByRole("button", { name: /Putuskan Google Drive/ }).click();
      await page.getByRole("button", { name: "Putuskan", exact: true }).click();
    },
    async () => page.getByLabel("Zona waktu").selectOption("Asia/Makassar"),
  ]) {
    await loginAs(context, first);
    const back = await switchSession(context, first, baseURL);
    await back.close();
    await page.goto("/app/akun");
    await expect(page.getByRole("heading", { name: first })).toBeVisible();
    const other = await switchSession(context, second, baseURL);
    await act();
    // Tab lama dibuka ulang dengan akun yang sedang masuk.
    await expectHome(page);
    await other.page.goto("/app/akun");
    await expect(other.page.getByText("Tersambung", { exact: true })).toBeVisible();
    await expect(other.page.getByLabel("Zona waktu")).toHaveValue("Asia/Jakarta");
    await other.close();
  }
});

test("saldo awal di tab lama tidak tertulis ke Sheet akun yang baru masuk", async ({ page, context, request, baseURL }, info) => {
  const first = emailFor(info, "saldo-lama");
  const second = emailFor(info, "saldo-baru");
  for (const email of [second, first]) {
    await login(page, email);
    await connectButton(page).click();
    await page.getByRole("link", { name: "Isi saldo awal" }).click({ timeout: 15_000 });
    await expect(page.getByLabel("M-Banking")).toBeVisible();
    if (email === second) await logout(page);
  }
  const other = await switchSession(context, second, baseURL);
  await page.getByLabel("M-Banking").fill("7000000");
  await page.getByRole("button", { name: "Simpan dan mulai" }).click();
  await expect(page.getByLabel("M-Banking")).toHaveCount(0);
  const files = await (await request.get(`http://127.0.0.1:54999/google/files?email=${encodeURIComponent(second)}`)).json();
  expect(files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables.Akun).toHaveLength(1);
  await other.close();
});

test("semua route yang mengubah data menolak pemilik form yang salah atau kosong", async ({ page }, info) => {
  await readySheet(page, emailFor(info, "pemilik-route"));
  for (const path of ["/api/sheet/entry", "/api/sheet/account", "/api/sheet/initial-balance", "/api/sheet/restore", "/api/sheet/setup", "/api/sheet/ledger", "/api/google/disconnect", "/api/profile/time-zone"]) {
    for (const owner of [undefined, "orang-lain"]) {
      const reply = await page.request.post(path, { headers: { ...headers, ...(owner && { "x-sisain-form-owner": owner }) }, data: {} });
      expect([reply.status(), (await reply.json()).error], path).toEqual([409, "other-user"]);
    }
  }
  await page.goto("/app/akun");
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
});
