import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { formatDate, monthOf, shiftDay, shiftMonth, todayIn, toSheetDate } from "../src/domain/date.ts";
import { emailFor, expectHome, readySheet, send } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const today = todayIn("Asia/Jakarta", new Date());
const lastMonth = shiftMonth(monthOf(today), -1);
const opening = `${shiftMonth(monthOf(today), -2)}-01`;
const day = (number: string) => `${lastMonth}-${number}`;
const short = (date: string) => formatDate(date).replace(/ \d{4}$/, "");
const span = (from: string, to: string) => (from === to ? formatDate(from) : `${formatDate(from)} sampai ${formatDate(to)}`);

const header = ["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek"];
type Cell = string | number | boolean;
type Cells = Record<string, Cell>;
const put = (request: APIRequestContext, email: string, tab: string, data: unknown[][]) => request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=${tab}`, { data });
const type = (request: APIRequestContext, email: string, rows: Cells[]) => put(request, email, "Transaksi", [header, ...rows.map((values) => header.map((name) => values[name] ?? ""))]);
async function table(request: APIRequestContext, email: string, tab: string): Promise<Cell[][]> {
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  return files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables[tab].slice(1);
}
const payday = async (request: APIRequestContext, email: string) => (await table(request, email, "_meta")).filter(([key]) => key === "perkiraan_gajian").map(([, value]) => value);
const salaries = async (request: APIRequestContext, email: string) => (await table(request, email, "Transaksi")).map((row) => [row[1], row[3], row[6], row[11]]);

async function open(page: Page, request: APIRequestContext, email: string) {
  await readySheet(page, email);
  await put(request, email, "Akun", [
    ["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"],
    ["M-Banking", "bank", 3_000_000, toSheetDate(opening), true],
    ["Cash", "tunai", 0, toSheetDate(opening), true],
  ]);
  await page.reload();
  await expect(page.getByText("M-Banking dan Cash")).toBeVisible({ timeout: 15_000 });
}
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const starts = (page: Page) => page.getByRole("switch", { name: "Mulai periode baru" });
const nextPayday = (page: Page) => page.getByLabel("Perkiraan gajian berikutnya");
const saved = (page: Page) => page.getByRole("status").filter({ hasText: "Tercatat!" });
const arrow = (page: Page, name: string) => page.getByRole("button", { name });
const title = (page: Page, text: string) => expect(page.getByText(text, { exact: true })).toBeVisible();
const home = (page: Page) => page.getByRole("link", { name: "Ke Beranda" }).click();
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  await page.screenshot({ path });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
};

async function openSalary(page: Page, amount: string, date?: string) {
  await page.getByRole("link", { name: "Uang masuk" }).click();
  await page.getByLabel("Nominal").fill(amount);
  await chip(page, "Gaji").click();
  if (date) await page.getByLabel("Tanggal dan jam").fill(`${date}T08:00`);
}
async function openPeriods(page: Page) {
  await page.getByRole("link", { name: "Lihat riwayat" }).click();
  await page.getByRole("button", { name: /^Filter/ }).click();
  await chip(page, "Periode gajian").click();
  await page.getByRole("button", { name: /^Tampilkan/ }).click();
}
/** Dari yang sedang berjalan ke yang paling lama. */
async function expectPeriods(page: Page, expected: [from: string, to: string][]) {
  for (const [index, [from, to]] of expected.entries()) {
    if (index > 0) await arrow(page, "Periode sebelumnya").click();
    await title(page, span(from, to));
  }
  await expect(arrow(page, "Periode sebelumnya")).toHaveCount(0);
}

test("angka uji periode dijalankan lewat app, cocok di Riwayat, tab Transaksi, dan _meta", async ({ page, request }, info) => {
  test.slow();
  const email = emailFor(info, "gaji");
  await open(page, request, email);
  await openSalary(page, "5000000", day("10"));
  await expect(starts(page)).toHaveAttribute("aria-checked", "true");
  // Dari tanggal 10, akhir bulan itu berjarak lebih dari 15 hari, tetapi bisa saja sudah lewat.
  expect(await nextPayday(page).inputValue() >= today).toBe(true);
  await nextPayday(page).fill(shiftDay(today, 5));
  await shoot(page, info.outputPath("gaji.png"));
  await page.getByRole("button", { name: "Simpan gaji" }).click();
  await expect(saved(page)).toContainText("Gaji Rp5.000.000 masuk ke M-BankingSaldo M-BankingRp8.000.000");
  expect(await payday(request, email)).toEqual([shiftDay(today, 5)]);
  await home(page);

  // Susulan: perkiraannya tidak ditanyakan dan tidak berubah.
  await openSalary(page, "200000", day("20"));
  await starts(page).click();
  await expect(nextPayday(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Simpan gaji" }).click();
  await expect(saved(page)).toBeVisible();
  await home(page);
  await openPeriods(page);
  await expectPeriods(page, [[day("10"), today], [opening, day("09")]]);
  await page.getByRole("link", { name: "Beranda" }).click();

  await openSalary(page, "5100000", day("28"));
  await nextPayday(page).fill(shiftDay(today, 9));
  await page.getByRole("button", { name: "Simpan gaji" }).click();
  await expect(saved(page)).toBeVisible();
  await home(page);
  expect(await payday(request, email)).toEqual([shiftDay(today, 9)]);
  expect(await salaries(request, email)).toEqual([[toSheetDate(day("10")), 5_000_000, "Gaji", true], [toSheetDate(day("20")), 200_000, "Gaji", false], [toSheetDate(day("28")), 5_100_000, "Gaji", true]]);
  await openPeriods(page);
  await expectPeriods(page, [[day("28"), today], [day("10"), day("27")], [opening, day("09")]]);
  await shoot(page, info.outputPath("periode.png"));
  await arrow(page, "Periode berikutnya").click();
  await expect(page.locator("dl")).toHaveText("KeluarRp0MasukRp5.200.000");

  // Diubah menjadi lebih awal, lalu gaji pertamanya dihapus. Perkiraannya tetap.
  await arrow(page, "Periode berikutnya").click();
  await page.getByRole("main").getByRole("listitem").getByRole("link").click();
  await expect(page.locator("dl")).toContainText("Mulai periode baruYa");
  await page.getByRole("link", { name: "Ubah transaksi" }).click();
  await expect(nextPayday(page)).toHaveCount(0);
  await page.getByLabel("Tanggal dan jam").fill(`${day("25")}T08:00`);
  await shoot(page, info.outputPath("ubah-gaji.png"));
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Perubahan tersimpan di Google Sheet.")).toBeVisible();
  await page.getByRole("link", { name: "Kembali" }).click();
  await expectPeriods(page, [[day("25"), today], [day("10"), day("24")], [opening, day("09")]]);
  await arrow(page, "Periode berikutnya").click();
  await page.getByRole("main").getByRole("listitem").filter({ hasText: "+Rp5.000.000" }).getByRole("link").click();
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Riwayat" })).toBeVisible();
  // Periode yang sedang dilihat sudah tidak ada, jadi kembali ke yang berjalan.
  await expectPeriods(page, [[day("25"), today], [opening, day("24")]]);
  expect(await payday(request, email)).toEqual([shiftDay(today, 9)]);
});

test("gaji yang diketik di Sheet: kosong dan TRUE memulai periode, FALSE tidak", async ({ page, request }, info) => {
  const email = emailFor(info, "ketik-gaji");
  await open(page, request, email);
  // Kategori bawaan Sheet asli sudah memuat Gaji.
  await put(request, email, "Kategori", [["nama", "arah", "budget"], ["Makan", "keluar"], ["Gaji", "masuk"], ["Jualan", "masuk"]]);
  const typed = (id: string, date: string, rest: Cells = {}): Cells => ({ id, tanggal: toSheetDate(date), jenis: "Masuk", nominal: 1_000_000, akun_tujuan: "M-Banking", kategori: "Gaji", ...rest });
  await type(request, email, [typed("a", day("05")), typed("b", day("10"), { mulai_periode: true }), typed("c", day("15"), { mulai_periode: false }), typed("d", day("20"), { kategori: "Jualan", mulai_periode: true })]);
  await page.reload();
  await expect(page.getByText("Rp7.000.000").first()).toBeVisible();
  await openPeriods(page);
  await expectPeriods(page, [[day("10"), today], [day("05"), day("09")], [opening, day("04")]]);
  await expect(page.getByText("Belum ada transaksi di periode ini.")).toBeVisible();
  // Gaji bertanggal mundur tidak menanyakan perkiraan, dan server pun tidak menulisnya.
  await page.getByRole("link", { name: "Beranda" }).click();
  await openSalary(page, "1000", day("02"));
  await expect(starts(page)).toBeVisible();
  await expect(nextPayday(page)).toHaveCount(0);
  const entry = { kind: "salary", id: "00000000-0000-4000-8000-000000000009", date: day("02"), time: "08:00", amount: 1_000, to: "Cash", note: null, startsPeriod: true, nextPayday: shiftDay(today, 3) };
  expect((await send(page.request, "/api/sheet/entry", entry)).status()).toBe(200);
  expect(await payday(request, email)).toEqual([]);
});

test("perkiraan gajian diisi dan diubah dari Lainnya", async ({ page, request }, info) => {
  const email = emailFor(info, "perkiraan");
  await open(page, request, email);
  await page.getByRole("link", { name: "Lainnya" }).click();
  await expect(page.getByRole("link", { name: /^Perkiraan gajian/ })).toHaveText("Perkiraan gajianBelum diisi");
  await page.getByRole("link", { name: /^Perkiraan gajian/ }).click();
  await expect(page.getByText("Isi tanggal gajian berikutnya.")).toBeVisible();
  const date = page.getByLabel("Tanggal", { exact: true });
  const submit = page.getByRole("button", { name: "Simpan tanggal" });
  await submit.click();
  await expect(page.getByText("Pilih hari ini atau tanggal sesudahnya.")).toBeVisible();
  await date.fill(shiftDay(today, -1));
  await submit.click();
  await expect(page.getByText("Pilih hari ini atau tanggal sesudahnya.")).toBeVisible();
  await date.fill(shiftDay(today, 14));
  await title(page, "14 hari lagi");
  await submit.click();
  await expect(page.getByText("Perkiraan gajian tersimpan di Google Sheet.")).toBeVisible();
  await shoot(page, info.outputPath("perkiraan.png"));
  expect(await payday(request, email)).toEqual([shiftDay(today, 14)]);
  await submit.click();
  await expect(page.getByText("Perkiraan gajian tersimpan di Google Sheet.")).toBeVisible();
  expect(await payday(request, email)).toEqual([shiftDay(today, 14)]);

  await page.route("**/api/sheet/payday", (route) => route.abort("internetdisconnected"));
  await date.fill(shiftDay(today, 20));
  await submit.click();
  await expect(page.getByText("Tidak ada internet. Tanggal belum tersimpan. Periksa internet, lalu simpan lagi.")).toBeVisible();
  await expect(date).toHaveValue(shiftDay(today, 20));
  await page.unroute("**/api/sheet/payday");
  await page.getByRole("link", { name: "Kembali" }).click();
  await expect(page.getByRole("link", { name: /^Perkiraan gajian/ })).toHaveText(`Perkiraan gajian${short(shiftDay(today, 14))}`);
  await shoot(page, info.outputPath("lainnya.png"));

  await put(request, email, "_meta", [["kunci", "nilai"], ["versi_skema", "1"], ["perkiraan_gajian", shiftDay(today, -2)]]);
  await page.goto("/app");
  await expectHome(page);
  await expect(page.getByText("M-Banking dan Cash")).toBeVisible();
  await page.goto("/app/perkiraan-gajian");
  await title(page, "Sudah lewat 2 hari");
});

test("gaji tanpa internet tidak masuk antrean, dan jawaban yang hilang tidak membuatnya dobel", async ({ page, request }, info) => {
  const email = emailFor(info, "telan-gaji");
  await open(page, request, email);
  await openSalary(page, "5000000");
  await page.route("**/api/sheet/entry", (route) => route.abort("internetdisconnected"));
  await page.getByRole("button", { name: "Simpan gaji" }).click();
  await expect(page.getByText("Tidak ada internet. Catatan belum tersimpan. Periksa internet, lalu simpan lagi.")).toBeVisible();
  await expect(page.getByLabel("Nominal")).toHaveValue("5.000.000");
  await page.unroute("**/api/sheet/entry");
  const suggested = await nextPayday(page).inputValue();
  await page.getByRole("button", { name: "Simpan gaji" }).click();
  await expect(saved(page)).toBeVisible();
  expect(await salaries(request, email)).toHaveLength(1);
  expect(await payday(request, email)).toEqual([suggested]);

  const entry = { kind: "salary", id: "00000000-0000-4000-8000-000000000001", date: today, time: "08:00", amount: 1_000, to: "Cash", note: null, startsPeriod: true, nextPayday: shiftDay(today, 3) };
  const statuses = await Promise.all([1, 2, 3].map(async () => (await send(page.request, "/api/sheet/entry", entry)).status()));
  expect(statuses).toContain(200);
  expect((await send(page.request, "/api/sheet/entry", entry)).status()).toBe(200);
  expect(await salaries(request, email)).toHaveLength(2);
  expect(await payday(request, email)).toEqual([shiftDay(today, 3)]);
  for (const wrong of [{ nextPayday: shiftDay(today, -1) }, { startsPeriod: false }, { startsPeriod: "ya" }, { to: "Bukan akun" }, { amount: 0 }]) {
    expect((await send(page.request, "/api/sheet/entry", { ...entry, id: "00000000-0000-4000-8000-000000000002", ...wrong })).status()).toBe(422);
  }
  expect(await salaries(request, email)).toHaveLength(2);
});

test("dua akun: perkiraan gajian hanya masuk ke Sheet milik sesi, dan tanpa sesi ditolak", async ({ page, request, browser }, info) => {
  const email = emailFor(info, "gaji-a");
  await readySheet(page, email);
  const other = await browser.newContext();
  const otherEmail = emailFor(info, "gaji-b");
  await readySheet(await other.newPage(), otherEmail);
  const { userId } = await (await send(page.request, "/api/sheet/ledger")).json();
  const data = { date: shiftDay(today, 7), userId, spreadsheetId: "milik-orang" };
  expect((await send(other.request, "/api/sheet/payday", data)).status()).toBe(200);
  expect(await payday(request, otherEmail)).toEqual([shiftDay(today, 7)]);
  expect(await payday(request, email)).toEqual([]);

  const origin = "http://localhost:3100";
  expect((await other.request.post("/api/sheet/payday", { headers: { origin, "x-sisain-form-owner": userId }, data })).status()).toBe(409);
  expect((await request.post("/api/sheet/payday", { headers: { origin }, data })).status()).toBe(401);
  expect((await page.request.post("/api/sheet/payday", { headers: { origin: "https://jahat.test", "x-sisain-form-owner": userId }, data })).status()).toBe(403);
  for (const wrong of [null, {}, { date: "besok" }, { date: shiftDay(today, -1) }, { date: 5 }]) expect((await send(page.request, "/api/sheet/payday", wrong)).status()).toBe(422);
  expect(await payday(request, email)).toEqual([]);
  await other.close();
});

test("data lama di HP tanpa perkiraan gajian tetap terbuka", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "data-lama"));
  await page.evaluate(() => new Promise((resolve) => {
    const request = indexedDB.open("sisain");
    request.onsuccess = () => {
      const store = request.result.transaction("snapshots", "readwrite").objectStore("snapshots");
      const keys = store.getAllKeys();
      const all = store.getAll();
      all.onsuccess = () => {
        const saved = all.result[0];
        delete saved.ledger.nextPayday;
        store.put(saved, keys.result[0]!).onsuccess = () => { request.result.close(); resolve(null); };
      };
    };
  }));
  await page.route("**/api/sheet/ledger", (route) => route.abort("internetdisconnected"));
  await page.goto("/app/perkiraan-gajian");
  await expect(page.getByText("Isi tanggal gajian berikutnya.")).toBeVisible();
});
