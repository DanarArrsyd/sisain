import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { formatDate, formatMonth, monthOf, shiftMonth, todayIn, toSheetDate } from "../src/domain/date.ts";
import { emailFor, loginButton, readySheet } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const today = todayIn("Asia/Jakarta", new Date());
const thisMonth = monthOf(today);
const lastMonth = shiftMonth(thisMonth, -1);
const opening = `${shiftMonth(thisMonth, -2)}-01`;

const header = ["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek"];
type Cells = Record<string, string | number>;
const put = (request: APIRequestContext, email: string, tab: string, data: unknown[][]) =>
  request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=${tab}`, { data });
const typeInSheet = (request: APIRequestContext, email: string, rows: Cells[]) =>
  put(request, email, "Transaksi", [header, ...rows.map((values, index) => header.map((name) => values[name] ?? (name === "id" ? `r${index}` : "")))]);

const spend = (date: string, hour: number, amount: number, from: string, rest: Cells = {}): Cells =>
  ({ tanggal: toSheetDate(date), jam: hour / 24, jenis: "Keluar", nominal: amount, akun_asal: from, kategori: "Makan", metode: from === "Cash" ? "Cash" : "QRIS", ...rest });
const withdraw = (date: string, hour: number, amount: number, rest: Cells = {}): Cells =>
  ({ tanggal: toSheetDate(date), jam: hour / 24, jenis: "Pindah", nominal: amount, akun_asal: "M-Banking", akun_tujuan: "Cash", catatan: "Tarik tunai", ...rest });
const receive = (date: string, hour: number, amount: number): Cells =>
  ({ tanggal: toSheetDate(date), jam: hour / 24, jenis: "Masuk", nominal: amount, akun_tujuan: "M-Banking", kategori: "Jualan", catatan: "Jual barang bekas" });

/** Bulan lalu: masuk 150.000. Hari ini: tarik tunai dengan biaya admin, lalu dua belanja. */
const sample = [
  receive(`${lastMonth}-15`, 10, 150_000),
  spend(`${lastMonth}-20`, 18, 25_000, "M-Banking", { kategori: "Transport", catatan: "Bensin" }),
  withdraw(today, 0, 500_000, { grup: "g1" }),
  spend(today, 0, 6_500, "M-Banking", { kategori: "Transport", grup: "g1", metode: "" }),
  spend(today, 0, 25_000, "Cash"),
  spend(today, 0, 40_000, "M-Banking", { catatan: "Kopi susu" }),
];

async function open(page: Page, request: APIRequestContext, email: string, rows: Cells[] = sample) {
  await readySheet(page, email);
  await put(request, email, "Akun", [
    ["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"],
    ["M-Banking", "bank", 3_000_000, toSheetDate(opening), true],
    ["Cash", "tunai", 0, toSheetDate(opening), true],
  ]);
  await typeInSheet(request, email, rows);
  await page.reload();
  await expect(page.getByText("M-Banking dan Cash")).toBeVisible({ timeout: 15_000 });
}
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const rows = (page: Page) => page.getByRole("main").getByRole("listitem");
const totals = (page: Page) => page.locator("dl");
const title = (page: Page) => expect(page.getByRole("heading", { name: "Riwayat" })).toBeVisible();
const filterButton = (page: Page) => page.getByRole("button", { name: /^Filter/ });
const sheet = (page: Page) => page.getByRole("dialog", { name: "Filter" });
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1_300);
  await page.screenshot({ path });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
};

test("bulan, total, jenis, dan satu akun cocok dengan isi Sheet tanpa membaca Google lagi", async ({ page, request }, info) => {
  test.slow();
  await open(page, request, emailFor(info, "riwayat"));
  await expect(rows(page).filter({ hasText: "Tarik tunai" })).toContainText("transport Rp6.500");
  let reads = 0;
  page.on("request", (sent) => (reads += Number(sent.url().endsWith("/api/sheet/ledger"))));

  await page.getByRole("link", { name: "Lihat riwayat" }).click();
  await title(page);
  await expect(page.getByRole("link", { name: "Beranda" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText(formatMonth(thisMonth))).toBeVisible();
  await expect(totals(page)).toHaveText("KeluarRp71.500MasukRp0");
  await expect(rows(page)).toHaveText([
    "MakanKopi susu, QRIS, 00.00-Rp40.000",
    "MakanCash, 00.00-Rp25.000",
    "Tarik tunaiM-Banking ke Cash, transport Rp6.500, 00.00Rp500.000",
  ]);
  await expect(page.getByText("Keluar Rp71.500")).toBeVisible();
  await shoot(page, info.outputPath("riwayat.png"));

  await chip(page, "Keluar").click();
  await expect(chip(page, "Keluar")).toHaveAttribute("aria-pressed", "true");
  await expect(rows(page)).toHaveText([/^MakanKopi/, /^MakanCash/, "TransportM-Banking, 00.00-Rp6.500"]);
  await shoot(page, info.outputPath("jenis-keluar.png"));
  await chip(page, "Pindah").click();
  await expect(rows(page)).toHaveText(["Tarik tunaiM-Banking ke Cash, 00.00Rp500.000"]);
  await expect(totals(page)).toHaveText("KeluarRp71.500MasukRp0");
  await chip(page, "Masuk").click();
  await expect(page.getByText("Tidak ada transaksi yang cocok.")).toBeVisible();
  await page.getByRole("button", { name: "Hapus filter" }).click();
  await expect(rows(page)).toHaveCount(3);

  await expect(page.getByRole("button", { name: "Bulan berikutnya" })).toHaveCount(0);
  await page.getByRole("button", { name: "Bulan sebelumnya" }).click();
  await expect(totals(page)).toHaveText("KeluarRp25.000MasukRp150.000");
  await expect(page.getByRole("heading", { name: formatDate(`${lastMonth}-15`) })).toBeVisible();
  await page.getByRole("button", { name: "Bulan sebelumnya" }).click();
  await expect(page.getByText("Belum ada transaksi di bulan ini.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bulan sebelumnya" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Hapus filter" })).toHaveCount(0);
  await shoot(page, info.outputPath("bulan-kosong.png"));

  // Baris akun di Beranda membuka akun itu di bulan ini, tanpa sisa filter sebelumnya.
  await page.getByRole("link", { name: "Beranda" }).click();
  await page.getByRole("link", { name: /^M-Banking/ }).click();
  await expect(filterButton(page)).toHaveText("M-Banking");
  await expect(rows(page)).toHaveText([/-Rp40\.000Saldo Rp2\.578\.500$/, /^Tarik tunai.*-Rp500\.000Saldo Rp2\.618\.500$/]);
  await expect(totals(page)).toHaveText("KeluarRp46.500MasukRp0");
  await shoot(page, info.outputPath("riwayat-akun.png"));
  await page.getByRole("link", { name: "Beranda" }).click();
  await expect(page.getByRole("link", { name: /^M-Banking/ })).toHaveText("M-BankingRp2.578.500");

  await page.getByRole("link", { name: "Lainnya" }).click();
  await page.getByRole("link", { name: /^Akun dan saldo/ }).click();
  await page.getByRole("link", { name: /^Cash di tangan/ }).click();
  await expect(rows(page)).toHaveText([/-Rp25\.000Saldo Rp475\.000$/, /\+Rp500\.000Saldo Rp500\.000$/]);
  await page.getByRole("link", { name: "Lainnya" }).click();
  await page.getByRole("link", { name: "Riwayat" }).click();
  await expect(filterButton(page)).toHaveText("Filter");
  await expect(rows(page)).toHaveCount(3);
  expect(reads).toBe(0);
  expect(page.url()).toMatch(/\/app\/riwayat$/);
});

test("lembar filter: pencarian, tanggal, akun, kategori, batal, dan hapus", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "saring"));
  await page.getByRole("link", { name: "Lihat riwayat" }).click();
  await filterButton(page).click();
  await expect(sheet(page).getByRole("button", { name: "Tampilkan 3 transaksi" })).toBeVisible();
  await expect(sheet(page).getByText("Periode gajian")).toHaveCount(0);
  await chip(page, "M-Banking").click();
  await expect(sheet(page).getByRole("button", { name: "Tampilkan 2 transaksi" })).toBeVisible();
  await shoot(page, info.outputPath("riwayat-filter.png"));

  // Escape dan area gelap membatalkan perubahan.
  await page.keyboard.press("Escape");
  await expect(sheet(page)).toHaveCount(0);
  await expect(filterButton(page)).toHaveText("Filter");
  await filterButton(page).click();
  await expect(chip(page, "Semua akun")).toHaveAttribute("aria-pressed", "true");
  await page.mouse.click(180, 8);
  await expect(sheet(page)).toHaveCount(0);

  await filterButton(page).click();
  await chip(page, "M-Banking").click();
  await page.getByLabel("Kategori").selectOption("Makan");
  await page.getByRole("button", { name: "Tampilkan 1 transaksi" }).click();
  await expect(filterButton(page)).toHaveText("M-Banking+1");
  await expect(filterButton(page)).toHaveAccessibleName("Filter: M-Banking, Makan");
  await expect(rows(page)).toHaveText([/Kopi susu.*Saldo Rp2\.578\.500$/]);

  await filterButton(page).click();
  await sheet(page).getByRole("button", { name: "Hapus filter" }).click();
  await page.getByLabel("Cari").fill("KOPI");
  await page.keyboard.press("Enter");
  await expect(filterButton(page)).toHaveText("KOPI");
  await expect(rows(page)).toHaveCount(1);
  await expect(totals(page)).toHaveText("KeluarRp40.000MasukRp0");

  await filterButton(page).click();
  await page.getByLabel("Cari").fill("");
  await chip(page, "Pilih tanggal").click();
  await page.getByLabel("Dari").fill(today);
  await page.getByLabel("Sampai").fill(`${lastMonth}-15`);
  await expect(page.getByText("Tanggal Dari tidak boleh setelah tanggal Sampai.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Tampilkan/ })).toBeDisabled();
  await page.getByLabel("Dari").fill(`${lastMonth}-15`);
  await page.getByLabel("Sampai").fill(`${lastMonth}-20`);
  await expect(page.getByRole("button", { name: "Tampilkan 2 transaksi" })).toBeInViewport({ ratio: 1 });
  await shoot(page, info.outputPath("filter-tanggal.png"));
  await page.getByRole("button", { name: "Tampilkan 2 transaksi" }).click();
  await expect(page.getByText(`${formatDate(`${lastMonth}-15`)} sampai ${formatDate(`${lastMonth}-20`)}`)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Bulan/ })).toHaveCount(0);
  await expect(totals(page)).toHaveText("KeluarRp25.000MasukRp150.000");

  await filterButton(page).click();
  await page.getByLabel("Cari").fill("tidak ada yang begini");
  await page.getByRole("button", { name: "Tampilkan 0 transaksi" }).click();
  await expect(page.getByText("Tidak ada transaksi yang cocok.")).toBeVisible();
  await shoot(page, info.outputPath("riwayat-kosong.png"));
  await page.getByRole("button", { name: "Hapus filter" }).click();
  await expect(page.getByText(formatMonth(thisMonth))).toBeVisible();
  await expect(rows(page)).toHaveCount(3);
});

test("50 sekali muat, nominal besar tetap muat, dan total mencakup semuanya", async ({ page, request }, info) => {
  const many = Array.from({ length: 60 }, () => spend(today, 0, 999_999_999, "Cash"));
  await open(page, request, emailFor(info, "banyak"), many);
  await page.getByRole("link", { name: "Lihat riwayat" }).click();
  await expect(rows(page)).toHaveCount(50);
  await expect(totals(page)).toContainText("Rp59.999.999.940");
  expect(await totals(page).locator("dd").evaluateAll((amounts) => amounts.every((amount) => amount.scrollWidth <= amount.clientWidth))).toBe(true);
  await shoot(page, info.outputPath("nominal-besar.png"));
  await page.getByRole("button", { name: "Tampilkan lebih banyak" }).click();
  await expect(rows(page)).toHaveCount(60);
  await expect(page.getByRole("button", { name: "Tampilkan lebih banyak" })).toHaveCount(0);
});

test("memuat, gagal dengan data lama, dan gagal tanpa data", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "galat"));
  await page.route("**/api/sheet/ledger", (route) => route.fulfill({ status: 502, body: "" }));
  await page.goto("/app/riwayat");
  await expect(page.getByText(/^Google Sheet tidak bisa dibaca\. Yang tampil adalah data terakhir pukul/)).toBeVisible();
  await expect(rows(page)).toHaveCount(3);
  await shoot(page, info.outputPath("gagal.png"));

  await page.evaluate(() => new Promise((resolve) => {
    const open = indexedDB.open("sisain");
    open.onsuccess = () => {
      const store = open.result.transaction("snapshots", "readwrite").objectStore("snapshots");
      store.clear().onsuccess = () => { open.result.close(); resolve(null); };
    };
  }));
  await page.reload();
  await expect(page.getByText("Google Sheet tidak bisa dibaca. Periksa internet, lalu coba lagi.")).toBeVisible();
  await page.unroute("**/api/sheet/ledger");

  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/sheet/ledger", async (route) => {
    await held;
    await route.continue();
  });
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText("Membaca Google Sheet")).toBeVisible();
  release();
  await expect(rows(page)).toHaveCount(3);
});

test("satu HP dua akun: Riwayat dan filter akun pertama tidak terlihat akun kedua", async ({ page, context, request, browser }, info) => {
  test.slow();
  await open(page, request, emailFor(info, "riwayat-a"));
  await page.getByRole("link", { name: /^M-Banking/ }).click();
  await filterButton(page).click();
  await page.getByLabel("Cari").fill("kopi");
  await page.getByRole("button", { name: "Tampilkan 1 transaksi" }).click();
  await expect(rows(page)).toHaveCount(1);

  const other = await browser.newContext();
  const second = await other.newPage();
  await open(second, request, emailFor(info, "riwayat-b"), [spend(today, 0, 11_000, "Cash", { catatan: "Milik B" })]);

  // Sesi berganti di tab yang sama tanpa memuat ulang halaman.
  await context.clearCookies({ name: /^sb-/ });
  await context.addCookies((await other.cookies()).filter(({ name }) => name.startsWith("sb-")));
  await page.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 120_000;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText("Milik B")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("link", { name: "Riwayat" }).or(page.getByRole("link", { name: "Lihat riwayat" })).first().click();
  await expect(filterButton(page)).toHaveText("Filter");
  await expect(rows(page)).toHaveText([/Milik B/]);
  await expect(page.getByText(/kopi/i)).toHaveCount(0);
  await other.close();

  await page.goto("/app/akun");
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(page)).toBeVisible();
  await page.goto("/app/riwayat");
  await expect(loginButton(page)).toBeVisible();
});

test.describe("dengan service worker", () => {
  test.use({ serviceWorkers: "allow" });

  test("Riwayat terbuka tanpa internet, dengan catatan yang belum terkirim dan akun terpilih", async ({ page, context, request }, info) => {
    await open(page, request, emailFor(info, "riwayat-terbang"));
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      while (!navigator.serviceWorker.controller) await new Promise((resolve) => setTimeout(resolve, 50));
    });
    await context.setOffline(true);
    await page.goto("/app/riwayat");
    await expect(page.getByText(/^Sedang offline\. Yang tampil adalah data terakhir pukul/)).toBeVisible();
    await expect(rows(page)).toHaveCount(3);

    await page.getByRole("link", { name: "Catat", exact: true }).click();
    await chip(page, "20 rb").click();
    await chip(page, "Makan").click();
    await chip(page, "Cash").click();
    await page.getByRole("button", { name: "Simpan belanja" }).click();
    await page.getByRole("link", { name: "Ke Beranda" }).click();
    await page.getByRole("link", { name: /^Cash di tangan/ }).click();
    await expect(filterButton(page)).toHaveText("Cash");
    await expect(rows(page).filter({ hasText: "Belum terkirim" })).toHaveText([/-Rp20\.000Saldo Rp455\.000Belum terkirim$/]);
    await shoot(page, info.outputPath("offline.png"));

    await context.setOffline(false);
    await expect(rows(page).filter({ hasText: "Belum terkirim" })).toHaveCount(0, { timeout: 15_000 });
    await expect(filterButton(page)).toHaveText("Cash");
    await expect(rows(page)).toHaveCount(3);
  });
});
