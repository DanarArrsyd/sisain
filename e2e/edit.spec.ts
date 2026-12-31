import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { formatDate, monthOf, shiftMonth, todayIn, toSheetDate } from "../src/domain/date.ts";
import { emailFor, readySheet, send } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const today = todayIn("Asia/Jakarta", new Date());
const lastMonth = shiftMonth(monthOf(today), -1);
const opening = `${lastMonth}-01`;
const day = toSheetDate(today);

const header = ["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek", "warna"];
type Cell = string | number | boolean;
type Cells = Record<string, Cell>;
const put = (request: APIRequestContext, email: string, tab: string, data: unknown[][]) =>
  request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=${tab}`, { data });
const type = (request: APIRequestContext, email: string, rows: Cells[]) => put(request, email, "Transaksi", [header, ...rows.map((values) => header.map((name) => values[name] ?? ""))]);
async function sheetFile(request: APIRequestContext, email: string): Promise<{ batches: number; rows: Cells[] }> {
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  const file = files.find(({ name }: { name: string }) => name === "Keuangan Danar");
  const [columns, ...rows] = file.tables.Transaksi as [string[], ...Cell[][]];
  return { batches: file.batches, rows: rows.map((cells) => Object.fromEntries(columns.map((name, index) => [name, cells[index] ?? ""]).filter(([, cell]) => cell !== ""))) };
}
const sheetRows = async (request: APIRequestContext, email: string) => (await sheetFile(request, email)).rows;

// Baris 1 sampai 3 di docs/RULES.md, dengan kolom tambahan milik pengguna.
const withdrawal: Cells = { id: "t1", tanggal: day, jenis: "Pindah", nominal: 500_000, akun_asal: "M-Banking", akun_tujuan: "Cash", catatan: "Tarik tunai", warna: "biru" };
const cashLunch: Cells = { id: "k1", tanggal: day, jenis: "Keluar", nominal: 25_000, akun_asal: "Cash", kategori: "Makan", metode: "Cash", warna: "merah" };
const lunch: Cells = { id: "q1", tanggal: day, jenis: "Keluar", nominal: 40_000, akun_asal: "M-Banking", kategori: "Makan", metode: "QRIS", jam: 0, catatan: "Makan siang", warna: "hijau" };
const sample = [withdrawal, cashLunch, lunch];

async function open(page: Page, request: APIRequestContext, email: string, rows: Cells[] = sample) {
  await readySheet(page, email);
  await put(request, email, "Akun", [
    ["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"],
    ["M-Banking", "bank", 3_000_000, toSheetDate(opening), true],
    ["Cash", "tunai", 0, toSheetDate(opening), true],
  ]);
  await type(request, email, rows);
  await page.reload();
  await expect(page.getByText("M-Banking dan Cash")).toBeVisible({ timeout: 15_000 });
}
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const row = (page: Page, text: string | RegExp) => page.getByRole("main").getByRole("listitem").filter({ hasText: text });
const rowLink = (page: Page, text: string | RegExp) => row(page, text).getByRole("link");
const detail = (page: Page) => expect(page.getByRole("heading", { name: "Detail transaksi" })).toBeVisible();
const field = (page: Page, label: string) => page.locator("dl > div").filter({ has: page.getByText(label, { exact: true }) }).locator("dd");
const hero = (page: Page, text: string) => expect(page.getByRole("heading", { name: "Uang yang ada" }).locator("+ p")).toHaveText(text);
const balance = (page: Page, name: string, text: string) => expect(page.getByRole("listitem").filter({ hasText: name }).first()).toContainText(text);
const editButton = (page: Page) => page.getByRole("link", { name: "Ubah transaksi" });
const save = (page: Page) => page.getByRole("button", { name: "Simpan perubahan" }).click();
const saved = (page: Page) => expect(page.getByText("Perubahan tersimpan di Google Sheet.")).toBeVisible();
const back = (page: Page) => page.getByRole("link", { name: "Kembali" }).click();
const dialog = (page: Page) => page.getByRole("dialog");
async function remove(page: Page) {
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await dialog(page).getByRole("button", { name: "Hapus", exact: true }).click();
}
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.screenshot({ path });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
};

test("angka uji ubah dan hapus dijalankan lewat app, cocok di Beranda, Riwayat, dan Sheet", async ({ page, request }, info) => {
  test.slow();
  const email = emailFor(info, "ubah");
  await open(page, request, email);
  await rowLink(page, "Makan siang").click();
  await detail(page);
  await expect(page.locator("dl")).toHaveText(`KategoriMakanBayar pakaiQRISDari akunM-BankingTanggal${formatDate(today)}, 00.00CatatanMakan siangSaldo setelahnyaRp2.460.000`);
  await shoot(page, info.outputPath("detail.png"));

  await editButton(page).click();
  await expect(page.getByLabel("Nominal")).toHaveValue("40.000");
  await expect(chip(page, "Makan")).toHaveAttribute("aria-pressed", "true");
  await expect(chip(page, "QRIS")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Catatan")).toHaveValue("Makan siang");
  await page.getByLabel("Nominal").fill("45000");
  await shoot(page, info.outputPath("ubah.png"));
  await save(page);
  await saved(page);
  await expect(field(page, "Saldo setelahnya")).toHaveText("Rp2.455.000");
  expect(await sheetRows(request, email)).toEqual([withdrawal, cashLunch, { ...lunch, nominal: 45_000 }]);

  await editButton(page).click();
  await chip(page, "Cash").click();
  await save(page);
  await saved(page);
  await back(page);
  await balance(page, "M-Banking", "Rp2.500.000");
  await balance(page, "Cash di tangan", "Rp430.000");

  await rowLink(page, "Tarik tunai").click();
  await expect(field(page, "Saldo M-Banking setelahnya")).toHaveText("Rp2.500.000");
  await editButton(page).click();
  // Barisnya tidak punya jam, dan tetap begitu.
  await expect(page.getByLabel("Tanggal", { exact: true })).toHaveValue(today);
  await page.getByLabel("Biaya admin").fill("6500");
  await shoot(page, info.outputPath("ubah-pindah.png"));
  await save(page);
  await saved(page);
  await expect(field(page, "Biaya admin")).toHaveText("Rp6.500");
  const fee = { id: "t1-biaya", tanggal: day, jenis: "Keluar", nominal: 6_500, akun_asal: "M-Banking", kategori: "Biaya admin", grup: "t1" };
  const cashDinner = { ...lunch, nominal: 45_000, akun_asal: "Cash", metode: "Cash" };
  expect(await sheetRows(request, email)).toEqual([{ ...withdrawal, grup: "t1" }, cashLunch, cashDinner, fee]);

  await back(page);
  await page.getByRole("link", { name: "Lihat riwayat" }).click();
  await expect(page.locator("dl")).toHaveText("KeluarRp76.500MasukRp0");
  // Baris biayanya membuka tarik tunainya.
  await chip(page, "Keluar").click();
  await rowLink(page, "Biaya admin").click();
  await expect(page.locator("dl")).toContainText("Biaya adminRp6.500");
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(dialog(page)).toContainText("Hapus Tarik tunai Rp500.000?Saldo M-Banking kembali naik Rp506.500 dan Cash kembali turun Rp500.000. 2 baris di Sheet ikut terhapus.");
  await dialog(page).getByRole("button", { name: "Batal" }).click();
  expect(await sheetRows(request, email)).toHaveLength(4);
  await remove(page);
  await expect(page.getByRole("heading", { name: "Riwayat" })).toBeVisible();
  await expect(chip(page, "Keluar")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("dl")).toHaveText("KeluarRp70.000MasukRp0");
  expect(await sheetRows(request, email)).toEqual([cashLunch, cashDinner]);
  await page.getByRole("link", { name: "Beranda" }).click();
  await hero(page, "Rp2.930.000");
  await balance(page, "Cash di tangan", "-Rp70.000");
});

test("konflik saat ubah: baris tetap benar setelah disortir, dan pengguna memilih versinya", async ({ page, request }, info) => {
  const email = emailFor(info, "konflik");
  await open(page, request, email);
  await rowLink(page, "Makan siang").click();
  await editButton(page).click();
  await page.getByLabel("Nominal").fill("45000");
  await type(request, email, [{ ...lunch, nominal: 42_000, kategori: "Transport" }, withdrawal, cashLunch]);
  await save(page);
  await expect(dialog(page)).toContainText("Transaksi ini sudah diubah di SheetPilih versi yang mau dipakai.Di SheetKategori TransportRp42.000Perubahan iniKategori MakanRp45.000");
  await shoot(page, info.outputPath("konflik.png"));
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByLabel("Nominal")).toHaveValue("45.000");
  await save(page);
  await page.getByRole("button", { name: "Pakai yang ini" }).click();
  await saved(page);
  expect(await sheetRows(request, email)).toEqual([{ ...lunch, nominal: 45_000 }, withdrawal, cashLunch]);

  await editButton(page).click();
  await page.getByLabel("Nominal").fill("1000");
  await type(request, email, [withdrawal, { ...lunch, nominal: 43_000 }]);
  await save(page);
  await page.getByRole("button", { name: "Pakai dari Sheet" }).click();
  await detail(page);
  await expect(page.getByText("-Rp43.000")).toBeVisible();
  expect(await sheetRows(request, email)).toEqual([withdrawal, { ...lunch, nominal: 43_000 }]);

  // Dihapus di Sheet selama form terbuka: tidak dibuat ulang.
  await editButton(page).click();
  await page.getByLabel("Nominal").fill("2000");
  await type(request, email, [withdrawal]);
  await save(page);
  await expect(page.getByText("Transaksi ini sudah dihapus di Sheet.")).toBeVisible();
  expect(await sheetRows(request, email)).toEqual([withdrawal]);
});

test("konflik saat hapus: tidak ada yang dihapus, dan baris yang salah diarahkan ke Perlu dicek", async ({ page, request }, info) => {
  const email = emailFor(info, "hapus");
  await open(page, request, email);
  await rowLink(page, "Makan siang").click();
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(dialog(page)).toContainText("Hapus Makan Rp40.000?Saldo M-Banking kembali naik Rp40.000. Baris di Sheet ikut terhapus.");
  await shoot(page, info.outputPath("hapus.png"));
  await type(request, email, [lunch, { ...withdrawal }, cashLunch].map((cells) => (cells.id === "q1" ? { ...cells, nominal: 41_000 } : cells)));
  await dialog(page).getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByText("Transaksi ini sudah diubah di Sheet. Ini versi terbarunya.")).toBeVisible();
  await expect(page.getByText("-Rp41.000")).toBeVisible();
  expect(await sheetRows(request, email)).toHaveLength(3);

  const broken = [{ ...lunch, nominal: "empat puluh" }, withdrawal, cashLunch];
  await type(request, email, broken);
  await remove(page);
  await expect(page.getByText("Baris transaksi ini perlu dicek di Sheet dan belum dihitung.")).toBeVisible();
  expect((await sheetRows(request, email)).map(({ id }) => id)).toEqual(["q1", "t1", "k1"]);
  await page.getByRole("link", { name: "Lihat yang perlu dicek" }).click();
  await expect(page.getByText("Nominal harus angka bulat lebih dari 0")).toBeVisible();

  // Sudah dihapus lebih dulu di Sheet: hasilnya sama dengan yang diminta.
  await type(request, email, [lunch, withdrawal]);
  await page.getByRole("button", { name: "Muat ulang" }).click();
  await expect(page.getByText("Semua baris di Sheet sudah dihitung.")).toBeVisible();
  await back(page);
  await rowLink(page, "Makan siang").click();
  await type(request, email, [withdrawal]);
  await remove(page);
  await hero(page, "Rp3.000.000");
  expect(await sheetRows(request, email)).toEqual([withdrawal]);
});

test("jawaban Google hilang setelah tertulis: berhasil, dan kiriman ulang tidak menulis lagi", async ({ page, request }, info) => {
  for (const action of ["edit", "delete"] as const) {
    const email = emailFor(info, `telan-${action}`);
    await page.context().clearCookies();
    await open(page, request, email);
    const [seen] = (await (await send(page.request, "/api/sheet/ledger")).json()).ledger.transactions.filter(({ id }: { id: string }) => id === "q1");
    const { date, time, category, method, from, note } = seen;
    const body = { seen: [seen], draft: { kind: "expense", amount: 45_000, date, time, category, method, from, note } };
    expect((await send(page.request, `/api/sheet/entry/${action}`, body)).status()).toBe(200);
    const after = await sheetFile(request, email);
    expect(after.rows).toEqual(action === "edit" ? [withdrawal, cashLunch, { ...lunch, nominal: 45_000 }] : [withdrawal, cashLunch]);
    expect((await send(page.request, `/api/sheet/entry/${action}`, body)).status()).toBe(200);
    expect(await sheetFile(request, email)).toEqual(after);
  }
});

test("Sheet disortir tepat saat menulis: app memperingatkan", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "geser-hapus"));
  await rowLink(page, "Makan siang").click();
  await remove(page);
  await expect(page.getByText(/^Sheet berubah tepat saat disimpan/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka Google Sheet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hapus", exact: true })).toHaveCount(0);
  await expect(editButton(page)).toHaveCount(0);
  await shoot(page, info.outputPath("geser.png"));

  await page.context().clearCookies();
  await open(page, request, emailFor(info, "geser-ubah"));
  await rowLink(page, "Makan siang").click();
  await editButton(page).click();
  await page.getByLabel("Nominal").fill("45000");
  await save(page);
  await expect(page.getByText(/^Sheet berubah tepat saat disimpan/)).toBeVisible();
});

test("akun lain tidak bisa mengubah atau menghapus, dan permintaan yang salah ditolak", async ({ page, request, browser }, info) => {
  const email = emailFor(info, "pemilik");
  await open(page, request, email);
  const { userId, ledger } = await (await send(page.request, "/api/sheet/ledger")).json();
  const seen = ledger.transactions.filter(({ id }: { id: string }) => id === "q1");
  const { date, time, category, method, from, note } = seen[0];
  const draft = { kind: "expense", amount: 1, date, time, category, method, from, note };

  const other = await browser.newContext();
  const otherEmail = emailFor(info, "penyusup");
  await readySheet(await other.newPage(), otherEmail);
  const origin = "http://localhost:3100";
  for (const path of ["/api/sheet/entry/edit", "/api/sheet/entry/delete"]) {
    // Tahu ID dan isinya pun hanya mencari di Sheet miliknya sendiri.
    const reply = await send(other.request, path, { seen, draft, userId, spreadsheetId: "milik-orang" });
    expect((await reply.json()).ledger.transactions).toEqual([]);
    expect((await other.request.post(path, { headers: { origin, "x-sisain-form-owner": userId }, data: { seen, draft } })).status()).toBe(409);
    expect((await request.post(path, { headers: { origin }, data: { seen, draft } })).status()).toBe(401);
    expect((await page.request.post(path, { headers: { origin: "https://jahat.test", "x-sisain-form-owner": userId }, data: { seen, draft } })).status()).toBe(403);
    for (const data of [null, {}, { seen: [] }, { seen: [{ id: null }] }, { seen: "q1" }]) expect((await send(page.request, path, data)).status()).toBe(422);
  }
  for (const wrong of [{ ...draft, amount: 0 }, { ...draft, amount: 1.5 }, { ...draft, from: "Bukan akun" }, { ...draft, date: "2999-01-01" }, { ...draft, kind: "income", to: "Cash" }, null]) {
    expect((await send(page.request, "/api/sheet/entry/edit", { seen, draft: wrong })).status()).toBe(422);
  }
  expect(await sheetRows(request, email)).toEqual(sample);
  await other.close();
});

test("di luar form app hanya bisa diubah di Sheet, dan posisi daftar tetap setelah kembali", async ({ page, request }, info) => {
  const many = Array.from({ length: 70 }, (_, index): Cells => ({ ...cashLunch, id: `b${index}`, catatan: `Nomor ${index}`, nominal: 1_000 + index }));
  const refund = { id: "r1", tanggal: day, jenis: "Refund", nominal: 9_000, akun_tujuan: "Cash", kategori: "Makan" };
  const linked = { ...cashLunch, id: "l1", kaitan: "tagihan:1", catatan: "Punya kaitan" };
  const income = { id: "m1", tanggal: day, jenis: "Masuk", nominal: 150_000, akun_tujuan: "Cash", kategori: "Jualan", jam: 0 };
  await open(page, request, emailFor(info, "luar"), [...many, refund, linked, income]);
  await page.getByRole("link", { name: "Lihat riwayat" }).click();
  await page.getByRole("button", { name: "Tampilkan lebih banyak" }).click();
  await rowLink(page, /Nomor 5,/).scrollIntoViewIfNeeded();
  const top = await page.evaluate(() => scrollY);
  expect(top).toBeGreaterThan(1_000);
  await rowLink(page, /Nomor 5,/).click();
  await detail(page);
  await back(page);
  await expect(rowLink(page, /Nomor 5,/)).toBeInViewport();
  expect(Math.abs((await page.evaluate(() => scrollY)) - top)).toBeLessThan(200);
  await expect(row(page, /./)).toHaveCount(73);

  await rowLink(page, "Refund").or(rowLink(page, /^Makan.*\+Rp9\.000$/)).first().click();
  await expect(editButton(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Buka Google Sheet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hapus", exact: true })).toBeVisible();
  await back(page);
  await rowLink(page, "Punya kaitan").click();
  await expect(page.getByRole("link", { name: "Buka Google Sheet" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hapus", exact: true })).toHaveCount(0);
  await back(page);

  await rowLink(page, "Jualan").click();
  await editButton(page).click();
  await expect(chip(page, "Jualan")).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Nominal").fill("");
  await save(page);
  await expect(page.getByText("Isi nominal lebih dari Rp0.")).toBeVisible();
  await page.getByLabel("Nominal").fill("175000");
  await chip(page, "M-Banking").click();
  await save(page);
  await saved(page);
  await expect(page.getByText("+Rp175.000")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Riwayat" })).toBeVisible();
});

test("gagal saat Google tidak menjawab, tanpa internet, dan catatan yang belum terkirim", async ({ page, context, request }, info) => {
  const email = emailFor(info, "galat-ubah");
  await open(page, request, email);
  await rowLink(page, "Makan siang").click();
  await editButton(page).click();
  await page.getByLabel("Nominal").fill("45000");
  const { userId } = await (await send(page.request, "/api/sheet/ledger")).json();
  await page.route("**/api/sheet/entry/**", (route) => route.fulfill({ status: 502, json: { error: "google", userId } }));
  await save(page);
  await expect(page.getByText(/^Google Sheet tidak menjawab\. Catatan belum tentu tersimpan/)).toBeVisible();
  await page.unroute("**/api/sheet/entry/**");
  await page.route("**/api/sheet/entry/**", (route) => route.abort("internetdisconnected"));
  await save(page);
  await expect(page.getByText(/^Tidak ada internet\. Catatan belum tersimpan/)).toBeVisible();
  await expect(page.getByLabel("Nominal")).toHaveValue("45.000");
  await page.getByRole("link", { name: "Batal" }).click();
  await remove(page);
  await expect(page.getByText("Tidak ada internet. Transaksi belum dihapus. Periksa internet, lalu coba lagi.")).toBeVisible();
  await expect(editButton(page)).toBeVisible();
  await page.unroute("**/api/sheet/entry/**");
  expect(await sheetRows(request, email)).toEqual(sample);

  await page.route("**/api/sheet/entry", (route) => route.abort("internetdisconnected"));
  await back(page);
  await page.getByRole("link", { name: "Catat", exact: true }).click();
  await chip(page, "20 rb").click();
  await chip(page, "Makan").click();
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await page.getByRole("link", { name: "Ke Beranda" }).click();
  await rowLink(page, "Belum terkirim").click();
  await expect(page.getByText("Belum terkirim. Bisa diubah atau dihapus setelah terkirim ke Google Sheet.")).toBeVisible();
  await expect(editButton(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hapus", exact: true })).toHaveCount(0);
  await context.unrouteAll();
});
