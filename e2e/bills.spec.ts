import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { formatDate, formatShortDate, monthOf, shiftDay, shiftMonth, todayIn, toSheetDate } from "../src/domain/date.ts";
import { emailFor, readySheet, send } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const today = todayIn("Asia/Jakarta", new Date());
const payday = shiftDay(today, 14);
const opening = `${shiftMonth(monthOf(today), -2)}-01`;
const dayOf = (date: string) => String(Number(date.slice(8)));
const uuid = (digit: number) => `00000000-0000-4000-8000-00000000000${digit}`;

const header = ["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek"];
const billHeader = ["id", "nama", "nominal", "tanggal_jatuh_tempo", "aktif"];
const fullHeader = [...billHeader, "kategori", "berulang", "tiap_tanggal"];
type Cell = string | number | boolean;
type Cells = Record<string, Cell>;
const put = (request: APIRequestContext, email: string, tab: string, data: unknown[][]) => request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=${tab}`, { data });
const typeRows = (request: APIRequestContext, email: string, rows: Cells[]) => put(request, email, "Transaksi", [header, ...rows.map((values) => header.map((name) => values[name] ?? ""))]);
async function sheet(request: APIRequestContext, email: string): Promise<{ tables: Record<string, Cell[][]>; batches: number }> {
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  return files.find(({ name }: { name: string }) => name === "Keuangan Danar");
}
const table = async (request: APIRequestContext, email: string, tab: string) => (await sheet(request, email)).tables[tab]!;
const payments = async (request: APIRequestContext, email: string) =>
  (await table(request, email, "Transaksi")).slice(1).filter((row) => String(row[9]).startsWith("tagihan:")).map((row) => [row[3], row[4], row[6], row[12]]);

const at = toSheetDate(today);
/** Keadaan setelah baris 3 di angka uji berurutan. */
const firstRows: Cells[] = [
  { id: "t1", tanggal: at, jenis: "Pindah", nominal: 500_000, akun_asal: "M-Banking", akun_tujuan: "Cash" },
  { id: "k1", tanggal: at, jenis: "Keluar", nominal: 25_000, akun_asal: "Cash", kategori: "Makan", metode: "Cash" },
  { id: "q1", tanggal: at, jenis: "Keluar", nominal: 40_000, akun_asal: "M-Banking", kategori: "Makan", metode: "QRIS" },
];

type Setup = { bills?: Cell[][]; rows?: Cells[]; nextPayday?: string | null };
async function open(page: Page, request: APIRequestContext, email: string, { bills, rows = firstRows, nextPayday = payday }: Setup = {}) {
  await readySheet(page, email);
  await put(request, email, "Akun", [
    ["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"],
    ["M-Banking", "bank", 3_000_000, toSheetDate(opening), true],
    ["Cash", "tunai", 0, toSheetDate(opening), true],
  ]);
  await typeRows(request, email, rows);
  await put(request, email, "_meta", [["kunci", "nilai"], ["versi_skema", "1"], ...(nextPayday ? [["perkiraan_gajian", nextPayday]] : [])]);
  if (bills) await put(request, email, "Tagihan", bills);
  await page.goto("/app/tagihan");
  await expect(heading(page, "Tagihan")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(nextPayday ? "Belum dibayar sebelum gajian" : "Belum dibayar bulan ini")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Memuat yang terbaru")).toHaveCount(0);
}
const heading = (page: Page, name: string) => page.getByRole("heading", { name, exact: true });
const total = (page: Page, text: string) => expect(page.getByText(/^Belum dibayar (sebelum gajian|bulan ini)$/).locator("+ p")).toHaveText(text);
const section = (page: Page, name: string) => page.locator("section").filter({ has: heading(page, name) });
const pay = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(`^Bayar ${name},`) });
const dialog = (page: Page) => page.getByRole("dialog");
const nav = (page: Page, name: string) => page.getByRole("navigation").getByRole("link", { name }).click();
const balances = async (page: Page, bank: string, cash: string) => {
  await nav(page, "Beranda");
  await expect(page.getByRole("link", { name: /^M-Banking/ })).toContainText(bank);
  await expect(page.getByRole("link", { name: /^Cash di tangan/ })).toContainText(cash);
};
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.screenshot({ path });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
};
async function add(page: Page, name: string, amount: string, day: string) {
  await page.getByRole("link", { name: /^Tambah/ }).click();
  await page.getByLabel("Nominal").fill(amount);
  await page.getByLabel("Nama").fill(name);
  await page.getByLabel("Jatuh tempo setiap tanggal").fill(day);
}
const save = (page: Page) => page.getByRole("button", { name: /^Simpan (tagihan|perubahan)$/ }).click();

test("angka uji tagihan dijalankan lewat app, dan Sheet versi 1 dimigrasi", async ({ page, request }, info) => {
  test.slow();
  const email = emailFor(info, "tagihan");
  await open(page, request, email);
  await expect(heading(page, "Belum ada tagihan")).toBeVisible();
  await expect(page.getByRole("navigation").getByRole("link")).toHaveText(["Beranda", "Tagihan", "Catat", "Lainnya"]);
  await shoot(page, info.outputPath("kosong.png"));

  const [first, second, third] = [12, 13, 14].map((days) => shiftDay(today, days)) as [string, string, string];
  await add(page, "Internet", "150000", dayOf(first));
  await expect(page.getByText(`Pertama jatuh tempo ${formatDate(first)}.`)).toBeVisible();
  await shoot(page, info.outputPath("tambah.png"));
  await save(page);
  await total(page, "Rp150.000");
  expect(await table(request, email, "Tagihan")).toEqual([fullHeader, [expect.any(String), "Internet", 150_000, toSheetDate(first), true, "Tagihan", true, ""]]);
  expect(await table(request, email, "_meta")).toContainEqual(["versi_skema", "2"]);

  await add(page, "Kuota HP", "65000", dayOf(second));
  await save(page);
  await total(page, "Rp215.000");
  await add(page, "Kos", "800000", dayOf(third));
  await save(page);
  await expect(section(page, "Setelah gajian")).toContainText("Kos");
  await total(page, "Rp215.000");
  await expect(page.getByText("2 tagihan", { exact: true })).toBeVisible();
  await expect(section(page, "Perlu dibayar").getByRole("listitem").first()).toContainText(`Internet${formatShortDate(first)}, 12 hari lagi`);
  await balances(page, "Rp2.460.000", "Rp475.000");
  await expect(page.getByRole("link", { name: /^Internet/ })).toContainText(`Jatuh tempo ${formatShortDate(first)}Rp150.000`);
  await shoot(page, info.outputPath("beranda.png"));
  await page.getByRole("link", { name: /^Internet/ }).click();

  await pay(page, "Internet").click();
  await expect(dialog(page).getByRole("button", { name: "Bayar Rp150.000" })).toBeFocused();
  await dialog(page).getByLabel("Nominal").fill("155000");
  await expect(dialog(page)).toContainText("Saldo M-Banking jadi Rp2.305.000.");
  await shoot(page, info.outputPath("bayar.png"));
  await dialog(page).getByRole("button", { name: "Bayar Rp155.000" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Pembayaran Internet tercatat." })).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
  await total(page, "Rp65.000");
  await expect(section(page, "Beres").getByRole("listitem")).toHaveText(["InternetRp155.000Lunas"]);
  await shoot(page, info.outputPath("tagihan.png"));

  await pay(page, "Kuota HP").click();
  await dialog(page).getByRole("button", { name: "Cash", exact: true }).click();
  await dialog(page).getByRole("button", { name: "Bayar Rp65.000" }).click();
  await total(page, "Rp0");
  await expect(page.getByText("Tidak ada lagi sebelum gajian.")).toBeVisible();
  expect(await payments(request, email)).toEqual([[155_000, "M-Banking", "Tagihan", "Internet"], [65_000, "Cash", "Tagihan", "Kuota HP"]]);
  await balances(page, "Rp2.305.000", "Rp410.000");

  // Pembayaran yang keliru dihapus, lalu tagihannya kembali belum dibayar.
  await page.getByRole("link", { name: /^Tagihan.*Internet/ }).click();
  await expect(page.getByRole("link", { name: "Ubah transaksi" })).toHaveCount(0);
  await page.getByRole("button", { name: "Hapus", exact: true }).click();
  await expect(dialog(page)).toContainText("Tagihannya kembali belum dibayar.");
  await dialog(page).getByRole("button", { name: "Hapus", exact: true }).click();
  await balances(page, "Rp2.460.000", "Rp410.000");
  await nav(page, "Tagihan");
  await total(page, "Rp150.000");
});

const old = (id: string, name: string, amount: number, date: string, ...rest: Cell[]): Cell[] => [id, name, amount, toSheetDate(date), true, ...rest];

test("yang lewat dan yang diketik di Sheet tampil benar, juga tanpa perkiraan gajian", async ({ page, request }, info) => {
  const email = emailFor(info, "terlewat-tagihan");
  const late = shiftDay(today, -2);
  await open(page, request, email, { bills: [billHeader, old("", "Listrik", 200_000, late), old("b2", "Internet", 150_000, shiftDay(today, 1)), old("b3", "Air", 50_000, today), ["b4", "Salah", "banyak", toSheetDate(today), true]] });
  await total(page, "Rp400.000");
  await expect(page.getByText("3 tagihan, 1 sudah lewat")).toBeVisible();
  await expect(section(page, "Sudah lewat")).toContainText("ListrikLewat 2 hariRp200.000Bayar");
  await expect(section(page, "Perlu dibayar").getByRole("listitem")).toHaveText([`Air${formatShortDate(today)}, hari iniRp50.000Bayar`, `Internet${formatShortDate(shiftDay(today, 1))}, besokRp150.000Bayar`]);
  // ID ketikan diisi, dan Sheet belum dimigrasi hanya karena dibaca.
  const bills = await table(request, email, "Tagihan");
  expect(bills[0]).toEqual(billHeader);
  expect(bills[1]![0]).toMatch(/^[0-9a-f-]{36}$/);
  await shoot(page, info.outputPath("lewat.png"));
  await nav(page, "Beranda");
  await expect(page.getByRole("link", { name: /^Listrik/ })).toContainText("Lewat 2 hari");
  await page.getByRole("link", { name: /perlu dicek/ }).click();
  await expect(page.getByText("Tab Tagihan, baris 5")).toBeVisible();

  await put(request, email, "_meta", [["kunci", "nilai"], ["versi_skema", "1"]]);
  await page.goto("/app/tagihan");
  await expect(page.getByText("Belum dibayar bulan ini")).toBeVisible({ timeout: 15_000 });
  await shoot(page, info.outputPath("tanpa-perkiraan.png"));
});

test("tambah: isian salah, sekali bayar, dan simpan yang jawabannya hilang tidak dobel", async ({ page, request }, info) => {
  const email = emailFor(info, "telan-tagihan");
  await open(page, request, email);
  await page.getByRole("link", { name: "Tambah tagihan" }).click();
  await save(page);
  await expect(page.getByText("Isi nominal lebih dari Rp0.")).toBeVisible();
  await page.getByLabel("Nominal").fill("300000");
  await save(page);
  await expect(page.getByText("Isi nama tagihan.")).toBeVisible();
  await page.getByLabel("Nama").fill("Pajak motor");
  await page.getByLabel("Jatuh tempo setiap tanggal").fill("32");
  await save(page);
  await expect(page.getByText("Isi tanggal 1 sampai 31.")).toBeVisible();
  await page.getByRole("switch", { name: "Berulang" }).click();
  await page.getByLabel("Jatuh tempo").fill(shiftDay(today, -1));
  await save(page);
  await expect(page.getByText("Pilih hari ini atau tanggal sesudahnya.")).toBeVisible();
  await page.getByLabel("Jatuh tempo").fill(shiftDay(today, 3));
  await shoot(page, info.outputPath("sekali.png"));
  await save(page);
  await total(page, "Rp300.000");
  expect((await table(request, email, "Tagihan")).slice(1).map((row) => row.slice(1))).toEqual([["Pajak motor", 300_000, toSheetDate(shiftDay(today, 3)), true, "Tagihan", false, ""]]);
});

test("ubah, konflik dengan Sheet, dan hentikan", async ({ page, request }, info) => {
  const email = emailFor(info, "ubah-tagihan");
  const due = shiftDay(today, 3);
  await open(page, request, email, { bills: [[...billHeader, "warna"], old("b1", "Internet", 150_000, due, "biru")] });
  await page.getByRole("link", { name: /^Internet/ }).click();
  await expect(page.getByLabel("Jatuh tempo setiap tanggal")).toHaveValue(dayOf(due));
  await expect(page.getByRole("switch")).toHaveCount(0);
  await page.getByLabel("Nominal").fill("170000");
  await page.getByLabel("Kategori").selectOption("Makan");
  await shoot(page, info.outputPath("ubah.png"));
  await put(request, email, "Tagihan", [[...billHeader, "warna"], old("b1", "Internet", 160_000, due, "biru")]);
  await save(page);
  await expect(page.getByRole("status")).toContainText(`Internet, Rp160.000, Tagihan, setiap tanggal ${dayOf(due)}.`);
  await expect(page.getByLabel("Nominal")).toHaveValue("170.000");
  await shoot(page, info.outputPath("konflik.png"));
  await save(page);
  await total(page, "Rp170.000");
  expect(await table(request, email, "Tagihan")).toEqual([[...billHeader, "warna", "kategori", "berulang", "tiap_tanggal"], [...old("b1", "Internet", 170_000, due, "biru"), "Makan", true]]);

  await page.getByRole("link", { name: /^Internet/ }).click();
  await page.getByRole("button", { name: "Hentikan tagihan" }).click();
  await shoot(page, info.outputPath("hentikan.png"));
  await dialog(page).getByRole("button", { name: "Batal" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Hentikan tagihan" }).click();
  await dialog(page).getByRole("button", { name: "Hentikan" }).click();
  await expect(heading(page, "Belum ada tagihan")).toBeVisible();
  expect((await table(request, email, "Tagihan"))[1]!.slice(0, 5)).toEqual(["b1", "Internet", 170_000, toSheetDate(due), false]);
});

test("satu bulan tidak bisa dibayar dua kali, dan kiriman ulang tetap satu baris", async ({ page, request }, info) => {
  const email = emailFor(info, "bayar-dobel");
  const due = shiftDay(today, 3);
  await open(page, request, email, { bills: [billHeader, old("b1", "Internet", 150_000, due)] });
  const month = monthOf(due);
  const entry = { kind: "bill", id: uuid(1), date: today, time: "00:00", amount: 150_000, bill: "b1", month, from: "M-Banking" };
  const status = async (body: object) => (await send(page.request, "/api/sheet/entry", body)).status();
  expect(await Promise.all([entry, entry, entry].map(status))).toContain(200);
  expect(await status(entry)).toBe(200);
  expect(await payments(request, email)).toHaveLength(1);
  expect(await status({ ...entry, id: uuid(2) })).toBe(422);
  expect(await status({ ...entry, id: uuid(3), bill: "b9" })).toBe(422);
  expect(await status({ ...entry, id: uuid(4), month: "2000-01" })).toBe(422);
  expect(await payments(request, email)).toHaveLength(1);

  // Layar ini belum tahu tagihannya sudah dibayar dari tempat lain.
  await pay(page, "Internet").click();
  await dialog(page).getByRole("button", { name: /^Bayar Rp/ }).click();
  await expect(dialog(page).getByRole("alert")).toHaveText("Tagihan ini sudah punya pembayaran di Sheet.");
  await dialog(page).getByRole("button", { name: "Batal" }).click();
  await expect(section(page, "Beres")).toContainText("Internet");
  await total(page, "Rp0");

  // Pembayaran yang barisnya menjadi salah tetap dianggap ada.
  const rows = await table(request, email, "Transaksi");
  await put(request, email, "Transaksi", rows.map((row) => (row[0] === uuid(1) ? row.map((cell, index) => (index === 3 ? "banyak" : cell)) : row)));
  expect(await status({ ...entry, id: uuid(5) })).toBe(422);
});

test("tanpa internet: bayar dan tambah gagal dengan jelas, lalu bisa diulang", async ({ page, request, context }, info) => {
  const email = emailFor(info, "luring");
  await open(page, request, email, { bills: [billHeader, old("b1", "Internet", 150_000, shiftDay(today, 3))] });
  await pay(page, "Internet").click();
  await context.setOffline(true);
  await dialog(page).getByRole("button", { name: /^Bayar Rp/ }).click();
  await expect(dialog(page).getByRole("alert")).toContainText("Tidak ada internet.");
  await shoot(page, info.outputPath("bayar-offline.png"));
  await context.setOffline(false);
  await dialog(page).getByRole("button", { name: /^Bayar Rp/ }).click();
  await expect(dialog(page)).toHaveCount(0);
  await total(page, "Rp0");
  expect(await payments(request, email)).toHaveLength(1);
});

test("akun lain tidak bisa membaca, mengubah, atau membayar tagihan", async ({ page, request, browser }, info) => {
  const email = emailFor(info, "pemilik-tagihan");
  const due = shiftDay(today, 3);
  await open(page, request, email, { bills: [fullHeader, old("b1", "Internet", 150_000, due, "Tagihan", true)] });
  const { userId, ledger } = await (await send(page.request, "/api/sheet/ledger")).json();
  expect(ledger.bills).toHaveLength(1);
  const before = await sheet(request, email);

  const other = await browser.newContext();
  const otherEmail = emailFor(info, "penyusup-tagihan");
  await readySheet(await other.newPage(), otherEmail);
  const origin = "http://localhost:3100";
  const [seen] = ledger.bills;
  const draft = { name: "Diubah", amount: 1, category: "Tagihan", day: 1, dueDate: null, active: true };
  const bodies: [string, object][] = [
    ["/api/sheet/bill", { id: uuid(1), name: "Titipan", amount: 1_000, category: "Tagihan", recurring: true, day: 5, dueDate: null }],
    ["/api/sheet/bill/edit", { seen, draft }],
    ["/api/sheet/entry", { kind: "bill", id: uuid(2), date: today, time: "00:00", amount: 1_000, bill: "b1", month: monthOf(due), from: "M-Banking" }],
  ];
  for (const [path, body] of bodies) {
    // Tahu ID dan isinya pun hanya mencari di Sheet miliknya sendiri.
    const reply = await (await send(other.request, path, { ...body, userId, spreadsheetId: "milik-orang" })).json();
    expect(JSON.stringify(reply)).not.toContain("Internet");
    expect((await other.request.post(path, { headers: { origin, "x-sisain-form-owner": userId }, data: body })).status()).toBe(409);
    expect((await request.post(path, { headers: { origin }, data: body })).status()).toBe(401);
    expect((await other.request.post(path, { headers: { origin: "https://situs-lain.test" }, data: body })).status()).toBe(403);
  }
  expect((await table(request, otherEmail, "Tagihan")).slice(1).map((row) => row[1])).toEqual(["Titipan"]);
  expect(await sheet(request, email)).toEqual(before);
  for (const wrong of [null, {}, { seen }, { seen, draft: { ...draft, amount: -1 } }, { seen, draft: { ...draft, active: "ya" } }]) {
    expect((await send(page.request, "/api/sheet/bill/edit", wrong)).status()).toBe(422);
  }
  expect((await send(page.request, "/api/sheet/bill/edit", { seen: { ...seen, id: "b9" }, draft })).status()).toBe(409);
  expect(await sheet(request, email)).toEqual(before);
  await other.close();
});
