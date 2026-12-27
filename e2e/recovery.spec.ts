import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { connectButton, emailFor, login } from "./helpers";

type File = { id: string; name: string; tables: Record<string, unknown[][]> };
const fake = "http://127.0.0.1:54999/google";
const filesOf = async (request: APIRequestContext, email: string): Promise<File[]> =>
  (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
const sheetOf = async (request: APIRequestContext, email: string) =>
  (await filesOf(request, email)).filter(({ name }) => name === "Keuangan Danar");
const change = (request: APIRequestContext, email: string, kind: string) =>
  request.get(`${fake}/change?email=${encodeURIComponent(email)}&change=${kind}`);
const heading = (page: Page, name: string) => expect(page.getByRole("heading", { name })).toBeVisible();

async function readySheet(page: Page, email: string) {
  await login(page, email);
  await connectButton(page).click();
  await page.getByRole("link", { name: "Isi saldo awal" }).click({ timeout: 15_000 });
  await page.getByLabel("M-Banking").fill("3000000");
  await page.getByRole("button", { name: "Simpan dan mulai" }).click();
  await expect(page).toHaveURL("/app/akun");
}

for (const kind of ["trash-file", "trash-folder"]) {
  test(`Sheet di Sampah dipulihkan dengan isi yang sama (${kind})`, async ({ page, request }, info) => {
    const email = emailFor(info, kind);
    await readySheet(page, email);
    const before = await sheetOf(request, email);
    await change(request, email, kind);

    await page.goto("/app");
    await heading(page, "Sheet ada di Sampah");
    await expect(page.getByRole("link", { name: "Buka Google Drive" })).toHaveAttribute("href", "https://drive.google.com/drive/trash");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath("sampah.png"), fullPage: true });
    await page.getByRole("button", { name: "Pulihkan Sheet" }).click();
    await expect(page).toHaveURL("/app/akun");
    expect(await sheetOf(request, email)).toEqual(before);
  });
}

test("Sheet yang terhapus permanen bisa diganti baru, dan bisa ditunda", async ({ page, request }, info) => {
  const email = emailFor(info, "terhapus");
  await readySheet(page, email);
  const [old] = await sheetOf(request, email);
  await change(request, email, "delete");

  await page.goto("/app");
  await heading(page, "Sheet sudah dihapus permanen");
  await page.screenshot({ path: info.outputPath("terhapus.png"), fullPage: true });
  await page.getByRole("link", { name: "Nanti saja" }).click();
  await heading(page, "Akun Google");
  await page.goto("/app");
  await page.getByRole("button", { name: "Buat Sheet baru" }).click();
  await expect(page.getByRole("heading", { name: "Sheet sudah jadi" })).toBeVisible({ timeout: 15_000 });

  const sheets = await sheetOf(request, email);
  expect(sheets).toHaveLength(1);
  expect(sheets[0]!.id).not.toBe(old!.id);
  expect(sheets[0]!.tables.Akun).toHaveLength(1);
});

test("Sheet yang masih ada tidak bisa ditinggalkan lewat API, dan saldo tidak ditulis ke Sampah", async ({ page, request }, info) => {
  const email = emailFor(info, "utuh");
  await readySheet(page, email);
  const post = (path: string, body: object) =>
    page.evaluate(
      ([url, value]) => fetch(url!, { method: "POST", body: value }).then(async (r) => [r.status, await r.json()]),
      [path, JSON.stringify(body)],
    );
  expect(await post("/api/sheet/restore", { action: "start-over" })).toEqual([200, { result: "changed" }]);
  expect(await post("/api/sheet/restore", { action: "hapus" })).toEqual([422, { error: "invalid" }]);
  await page.goto("/app");
  await expect(page).toHaveURL("/app/akun");

  await change(request, email, "trash-file");
  expect(await post("/api/sheet/restore", { action: "start-over" })).toEqual([200, { result: "changed" }]);
  expect(await post("/api/sheet/initial-balance", { bank: 3_000_000, cash: 0, nextPayday: null })).toEqual([409, { error: "not-ready" }]);
  expect(await sheetOf(request, email)).toHaveLength(1);
});

test("izin yang dicabut di Google bisa dihubungkan ulang ke Sheet yang sama", async ({ page, request }, info) => {
  const email = emailFor(info, "izin");
  await readySheet(page, email);
  const before = await sheetOf(request, email);
  await change(request, email, "revoke");

  await page.goto("/app");
  await heading(page, "Koneksi Google terputus");
  await page.screenshot({ path: info.outputPath("terputus.png"), fullPage: true });
  await page.goto("/app");
  await heading(page, "Koneksi Google terputus");
  await page.getByRole("button", { name: "Hubungkan ulang" }).click();
  await expect(page).toHaveURL("/app/akun");
  expect(await sheetOf(request, email)).toEqual(before);
});

test("memutuskan Drive perlu konfirmasi, lalu bisa dihubungkan lagi tanpa Sheet dobel", async ({ page, request }, info) => {
  const email = emailFor(info, "lepas");
  await readySheet(page, email);
  const open = page.getByRole("button", { name: "Putuskan Google Drive" });
  const dialog = page.getByRole("dialog", { name: "Putuskan Google Drive?" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath("akun.png"), fullPage: true });

  await open.click();
  await expect(dialog).toBeVisible();
  await page.screenshot({ path: info.outputPath("dialog.png") });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await open.click();
  await dialog.getByRole("button", { name: "Batal" }).click();
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();

  await open.click();
  await dialog.getByRole("button", { name: "Putuskan" }).click();
  await expect(page.getByText("Belum tersambung")).toBeVisible();
  await expect(open).toHaveCount(0);
  expect(await sheetOf(request, email)).toHaveLength(1);

  await page.getByRole("link", { name: "Hubungkan Google Drive" }).click();
  await connectButton(page).click();
  await expect(page).toHaveURL("/app/akun", { timeout: 15_000 });
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
  expect(await sheetOf(request, email)).toHaveLength(1);
});

test("gagal mencabut izin tidak menghapus koneksi", async ({ page }, info) => {
  await readySheet(page, emailFor(info, "macet"));
  await page.getByRole("button", { name: "Putuskan Google Drive" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Putuskan" }).click();
  await expect(dialog.getByText("Google tidak menjawab. Belum ada yang berubah.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
});

test("zona waktu tersimpan per akun, dan kembali ke semula kalau gagal", async ({ page, browser }, info) => {
  await login(page, emailFor(info, "zona"));
  await page.goto("/app/akun");
  const zone = page.getByRole("combobox", { name: "Zona waktu" });
  await zone.selectOption("Asia/Makassar");
  await expect(page.getByText("Makassar", { exact: true })).toBeVisible();
  await expect(zone).toBeEnabled();
  await page.reload();
  await expect(zone).toHaveValue("Asia/Makassar");

  await page.route("**/api/profile/time-zone", (route) => route.abort("internetdisconnected"));
  await zone.selectOption("Asia/Jayapura");
  await expect(page.getByRole("alert").filter({ hasText: "lagi" })).toBeVisible();
  await expect(zone).toHaveValue("Asia/Makassar");

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await login(otherPage, emailFor(info, "zona-lain"));
  await otherPage.goto("/app/akun");
  await expect(otherPage.getByRole("combobox", { name: "Zona waktu" })).toHaveValue("Asia/Jakarta");
  await other.close();
});

test("semua perubahan menolak permintaan tanpa login, dari situs lain, dan isi yang salah", async ({ page, request }, info) => {
  await login(page, emailFor(info, "akses"));
  for (const path of ["/api/sheet/restore", "/api/google/disconnect", "/api/profile/time-zone"]) {
    expect((await request.post(path, { data: {}, headers: { origin: "http://localhost:3100" } })).status(), path).toBe(401);
    expect((await page.request.post(path, { data: {}, headers: { origin: "https://jahat.test" } })).status(), path).toBe(403);
  }
  const wrong = await page.request.post("/api/profile/time-zone", { data: { timeZone: "Asia/Singapore" }, headers: { origin: "http://localhost:3100" } });
  expect(wrong.status()).toBe(422);
});
