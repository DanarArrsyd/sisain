import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { connectButton, emailFor, expectHome, login, send } from "./helpers";

async function tablesOf(request: APIRequestContext, email: string) {
  const files = await (await request.get(`http://127.0.0.1:54999/google/files?email=${encodeURIComponent(email)}`)).json();
  return files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables;
}

async function openForm(page: Page, email: string) {
  await login(page, email);
  await connectButton(page).click();
  await page.getByRole("link", { name: "Isi saldo awal" }).click({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Isi saldo awal" })).toBeVisible();
}

const bank = (page: Page) => page.getByLabel("M-Banking");
const cash = (page: Page) => page.getByLabel("Cash di tangan");
const payday = (page: Page) => page.getByLabel("Perkiraan gajian berikutnya");
const save = (page: Page) => page.getByRole("button", { name: "Simpan dan mulai" });
const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
const saved = expectHome;

test("saldo awal di docs/RULES.md tertulis di Sheet, lalu app langsung terbuka", async ({ page, request }, info) => {
  const email = emailFor(info, "saldo");
  await openForm(page, email);
  await bank(page).fill("3000000");
  await expect(bank(page)).toHaveValue("Rp3.000.000");
  await expect(cash(page)).toHaveValue("Rp0");
  await payday(page).fill(inDays(14));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath("saldo.png"), fullPage: true });
  await save(page).click();
  // Tanggalnya diisi, jadi Beranda langsung menampilkan jatah hari ini: 3.000.000 dibagi 14 hari.
  const safe = page.getByRole("heading", { name: "Aman dipakai hari ini" }).locator("+ p");
  await expect(safe).toHaveText("Rp214.285", { timeout: 15_000 });

  const { Akun, _meta } = await tablesOf(request, email);
  expect(Akun.slice(1)).toEqual([
    ["M-Banking", "bank", 3_000_000, expect.any(Number), true],
    ["Cash", "tunai", 0, Akun[1][3], true],
  ]);
  expect(_meta.slice(2)).toEqual([["perkiraan_gajian", inDays(14)]]);
  await page.goto("/app");
  await expect(safe).toHaveText("Rp214.285", { timeout: 15_000 });
  await expect(page.getByText("Rp3.000.000").first()).toBeVisible();
});

test("titik ribuan muncul saat mengetik dan kursor tidak melompat", async ({ page }, info) => {
  await openForm(page, emailFor(info, "ketik"));
  await bank(page).click();
  await bank(page).press("End");
  await page.keyboard.type("1250000");
  await expect(bank(page)).toHaveValue("Rp1.250.000");
  for (let step = 0; step < 4; step++) await page.keyboard.press("ArrowLeft");
  await page.keyboard.type("9");
  await expect(bank(page)).toHaveValue("Rp12.509.000");
  await page.keyboard.press("Backspace");
  await expect(bank(page)).toHaveValue("Rp1.250.000");
  await bank(page).fill("Rp 125.000.000,00");
  await expect(bank(page)).toHaveValue("Rp125.000.000");
});

test("app yang ditutup sebelum mengisi saldo kembali ke layar yang sama", async ({ page }, info) => {
  await openForm(page, emailFor(info, "tunda"));
  await page.goto("/app");
  await expect(page.getByRole("link", { name: "Isi saldo awal" })).toBeVisible();
});

test("tanggal gajian yang sudah lewat ditolak dan isian tetap ada", async ({ page, request }, info) => {
  const email = emailFor(info, "lewat");
  await openForm(page, email);
  await bank(page).fill("500000");
  await payday(page).fill(inDays(-3));
  await save(page).click();
  await expect(page.getByText("Pilih hari ini atau tanggal sesudahnya.")).toBeVisible();
  await expect(bank(page)).toHaveValue("Rp500.000");
  expect((await tablesOf(request, email)).Akun).toHaveLength(1);
  await page.screenshot({ path: info.outputPath("salah.png"), fullPage: true });
  await payday(page).fill("");
  await save(page).click();
  await saved(page);
  expect((await tablesOf(request, email))._meta).toHaveLength(2);
});

test("menyimpan lagi setelah jawaban Google hilang tidak membuat akun dobel", async ({ page, request }, info) => {
  const email = emailFor(info, "hilang");
  await openForm(page, email);
  await bank(page).fill("3000000");
  await save(page).click();
  await expect(page.getByText("Saldo belum tentu tersimpan.")).toBeVisible();
  await page.screenshot({ path: info.outputPath("gagal.png"), fullPage: true });
  await save(page).click();
  await saved(page);
  expect((await tablesOf(request, email)).Akun).toHaveLength(3);
});

test("permintaan bersamaan tidak dobel, dan saldo yang sudah ada tidak ditimpa", async ({ page, request }, info) => {
  const email = emailFor(info, "bareng");
  await openForm(page, email);
  const post = async (amount: unknown) => {
    const response = await send(page.request, "/api/sheet/initial-balance", { bank: amount, cash: 0, nextPayday: null });
    return { status: response.status(), body: await response.json() };
  };
  const replies = await Promise.all(Array.from({ length: 5 }, () => post(3_000_000)));
  expect(replies.some(({ status }) => status === 200)).toBe(true);
  expect((await tablesOf(request, email)).Akun).toHaveLength(3);

  expect(await post(1)).toEqual({ status: 409, body: { error: "conflict" } });
  for (const amount of [-1, 0.5, "3000000", null]) expect(await post(amount)).toEqual({ status: 422, body: { invalid: "bank" } });
  expect((await tablesOf(request, email)).Akun[1][2]).toBe(3_000_000);
});

test("saldo hanya ditulis ke Sheet milik sendiri", async ({ browser, request }, info) => {
  const [a, b] = await Promise.all([browser.newContext(), browser.newContext()]);
  const [pageA, pageB] = await Promise.all([a.newPage(), b.newPage()]);
  const [emailA, emailB] = [emailFor(info, "punya-a"), emailFor(info, "punya-b")];
  await Promise.all([openForm(pageA, emailA), openForm(pageB, emailB)]);
  await bank(pageA).fill("7000000");
  await save(pageA).click();
  await saved(pageA);
  expect((await tablesOf(request, emailA)).Akun[1][2]).toBe(7_000_000);
  expect((await tablesOf(request, emailB)).Akun).toHaveLength(1);

  const body = { bank: 1, cash: 1, nextPayday: null };
  const url = "/api/sheet/initial-balance";
  expect((await request.post(url, { data: body, headers: { origin: "http://localhost:3100" } })).status()).toBe(401);
  expect((await a.request.post(url, { data: body, headers: { origin: "https://jahat.test" } })).status()).toBe(403);
  await Promise.all([a.close(), b.close()]);
});
