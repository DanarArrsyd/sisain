import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { connectButton, emailFor, finishSetup, login } from "./helpers";

type File = { name: string; appProperties: { sisain: string }; parents?: string[]; id: string; sheets: number[]; batches: number };
const filesOf = async (request: APIRequestContext, email: string): Promise<File[]> =>
  (await request.get(`http://127.0.0.1:54999/google/files?email=${encodeURIComponent(email)}`)).json();

async function expectOneSheet(request: APIRequestContext, email: string) {
  const files = await filesOf(request, email);
  expect(files.map(({ name }) => name).sort()).toEqual(["Keuangan Danar", "Sisain"]);
  const folder = files.find(({ name }) => name === "Sisain")!;
  const sheet = files.find(({ name }) => name === "Keuangan Danar")!;
  expect(sheet.parents).toEqual([folder.id]);
  expect([...sheet.sheets].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  expect(sheet.batches).toBe(2);
}

const ready = (page: Page) => expect(page.getByRole("heading", { name: "Sheet sudah jadi" })).toBeVisible({ timeout: 15_000 });

test("membuat satu folder dan satu Sheet lengkap, lalu bisa dibuka", async ({ page, request }, info) => {
  const email = emailFor(info, "sheet");
  await login(page, email);
  await connectButton(page).click();
  await expect(page.getByText("Sedang dibuat")).toBeVisible();
  await page.screenshot({ path: info.outputPath("membuat.png"), fullPage: true });
  await ready(page);
  await expectOneSheet(request, email);

  const link = page.getByRole("link", { name: "Buka Google Sheet" });
  await expect(link).toHaveAttribute("href", /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[\w-]+$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath("selesai.png"), fullPage: true });
  await finishSetup(page);
  await expect(page.getByText("Folder Sisain")).toBeVisible();
});

test("dua tab dan permintaan bersamaan tidak membuat file dobel", async ({ page, context, request }, info) => {
  const email = emailFor(info, "dobel");
  await login(page, email);
  await connectButton(page).click();
  const second = await context.newPage();
  await Promise.all([
    second.goto("/app"),
    ...Array.from({ length: 5 }, () => page.evaluate(() => fetch("/api/sheet/setup", { method: "POST" }).then(({ status }) => status))),
  ]);
  await ready(page);
  await expectOneSheet(request, email);
});

test("file yang sudah jadi tidak dibuat lagi walaupun jawaban Google hilang", async ({ page, request }, info) => {
  const email = emailFor(info, "putus");
  await login(page, email);
  await connectButton(page).click();
  await expect(page.getByText("Google tidak menjawab")).toBeVisible();
  await page.getByRole("button", { name: "Lanjutkan" }).click();
  await ready(page);
  await expectOneSheet(request, email);
});

test("gagal di tengah bisa ditinggal dan dilanjutkan", async ({ page, request }, info) => {
  const email = emailFor(info, "gagal");
  await login(page, email);
  await connectButton(page).click();
  await expect(page.getByText("Belum selesai. Yang sudah jadi tidak akan dibuat dua kali.")).toBeVisible();
  await expect(page.getByText("Selesai", { exact: true })).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.screenshot({ path: info.outputPath("gagal.png"), fullPage: true });

  await page.getByRole("link", { name: "Nanti saja" }).click();
  await page.getByRole("link", { name: "Lanjutkan membuat Google Sheet" }).click();
  await ready(page);
  await expectOneSheet(request, email);
});

test("internet putus menampilkan tombol Lanjutkan", async ({ page, context, request }, info) => {
  const email = emailFor(info, "offline");
  await login(page, email);
  await page.route("**/api/sheet/setup", (route) => route.abort("internetdisconnected"));
  await connectButton(page).click();
  await expect(page.getByRole("button", { name: "Lanjutkan" })).toBeVisible();
  await page.unroute("**/api/sheet/setup");
  await page.getByRole("button", { name: "Lanjutkan" }).click();
  await ready(page);
  await expectOneSheet(request, email);
  await context.close();
});

test("izin yang dicabut menampilkan layar terputus", async ({ page, request }, info) => {
  const email = emailFor(info, "dicabut");
  await login(page, email);
  await connectButton(page).click();
  await expect(page.getByRole("heading", { name: "Koneksi Google terputus" })).toBeVisible();
  expect(await filesOf(request, email)).toEqual([]);
});

test("Sheet satu akun tidak bisa dibuka atau dibuat oleh akun lain", async ({ browser, request }, info) => {
  const [a, b] = await Promise.all([browser.newContext(), browser.newContext()]);
  const [pageA, pageB] = await Promise.all([a.newPage(), b.newPage()]);
  const [emailA, emailB] = [emailFor(info, "milik-a"), emailFor(info, "milik-b")];
  await login(pageA, emailA);
  await login(pageB, emailB);
  await connectButton(pageA).click();
  await ready(pageA);

  await pageB.goto("/app/sheet-selesai");
  await expect(connectButton(pageB)).toBeVisible();
  expect(await pageB.evaluate(() => fetch("/api/sheet/setup", { method: "POST" }).then((response) => response.json()))).toEqual({ error: "disconnected" });
  expect(await filesOf(request, emailB)).toEqual([]);
  await expectOneSheet(request, emailA);

  const anonymous = await request.post("/api/sheet/setup", { headers: { origin: "http://localhost:3100" } });
  expect(anonymous.status()).toBe(401);
  const foreign = await a.request.post("/api/sheet/setup", { headers: { origin: "https://jahat.test" } });
  expect(foreign.status()).toBe(403);
  await Promise.all([a.close(), b.close()]);
});
