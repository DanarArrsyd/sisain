import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { formatShortDate, monthOf, shiftDay, shiftMonth, todayIn, toSheetDate } from "../src/domain/date.ts";
import { emailFor, readySheet } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const today = todayIn("Asia/Jakarta", new Date());
const at = toSheetDate(today);
const opening = toSheetDate(`${shiftMonth(monthOf(today), -2)}-01`);
type Cell = string | number | boolean;
const header = ["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek"];
const put = (request: APIRequestContext, email: string, tab: string, data: unknown[][]) => request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=${tab}`, { data });
const spending = (id: string, amount: number, from: string): Cell[] => [id, at, "Keluar", amount, from, "", "Makan"];

type Setup = { bank?: number; cash?: number; rows?: Cell[][]; bills?: Cell[][]; payday: number | null };
/** Baris di Sheet, lalu Beranda dimuat ulang. Payday dihitung dari hari ini. */
async function open(page: Page, request: APIRequestContext, email: string, { bank = 2_500_000, cash = 500_000, rows = [spending("k1", 25_000, "Cash"), spending("q1", 40_000, "M-Banking")], bills = [], payday }: Setup) {
  await readySheet(page, email);
  await put(request, email, "Akun", [["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"], ["M-Banking", "bank", bank, opening, true], ["Cash", "tunai", cash, opening, true]]);
  await put(request, email, "Transaksi", [header, ...rows]);
  await put(request, email, "Tagihan", [["id", "nama", "nominal", "tanggal_jatuh_tempo", "aktif", "kategori", "berulang"], ...bills]);
  await put(request, email, "_meta", [["kunci", "nilai"], ["versi_skema", "1"], ...(payday === null ? [] : [["perkiraan_gajian", shiftDay(today, payday)]])]);
  await page.goto("/app");
}
const once = (id: string, name: string, amount: number, days: number): Cell[] => [id, name, amount, toSheetDate(shiftDay(today, days)), true, "", false];
const hero = async (page: Page, label: string, amount: string) =>
  expect(page.getByRole("heading", { level: 1, name: label, exact: true }).locator("+ p")).toHaveText(amount, { timeout: 15_000 });
const mascot = (page: Page) => page.getByRole("button", { name: "Ajak Si Sisa bicara" });
const nav = (page: Page, name: string) => page.getByRole("navigation").getByRole("link", { name }).click();
const saved = (page: Page) => page.getByRole("status").filter({ hasText: "Tercatat!" });
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1_000);
  await page.screenshot({ path });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
};
async function spend(page: Page, amount: string, method: string) {
  await page.getByRole("link", { name: "Catat", exact: true }).click();
  await page.getByLabel("Nominal").fill(amount);
  await chip(page, "Makan").click();
  await chip(page, method).click();
  await page.getByRole("button", { name: "Simpan belanja" }).click();
}
const home = (page: Page) => page.getByRole("link", { name: "Ke Beranda" }).click();

test("angka uji Aman dipakai dijalankan lewat app", async ({ page, request }, info) => {
  test.slow();
  const email = emailFor(info, "aman-urut");
  await open(page, request, email, { payday: 14 });
  await hero(page, "Aman dipakai hari ini", "Rp149.285");
  await expect(page.getByText("14 hari lagi ke gajian", { exact: true })).toBeVisible();
  await expect(mascot(page)).toBeVisible();

  await nav(page, "Tagihan");
  await page.getByRole("link", { name: "Tambah tagihan" }).click();
  await page.getByLabel("Nominal").fill("150000");
  await page.getByLabel("Nama").fill("Internet");
  await page.getByLabel("Jatuh tempo setiap tanggal").fill(String(Number(shiftDay(today, 12).slice(8))));
  await page.getByRole("button", { name: "Simpan tagihan" }).click();
  await expect(page.getByText("Uangnya udah disisain. Tinggal bayar.")).toBeVisible();
  await shoot(page, info.outputPath("tagihan.png"));
  await nav(page, "Beranda");
  await hero(page, "Aman dipakai hari ini", "Rp138.571");

  await nav(page, "Lainnya");
  await page.getByRole("link", { name: /^Akun dan saldo/ }).click();
  await page.getByRole("link", { name: "Tambah", exact: true }).click();
  await page.getByLabel("Saldo sekarang").fill("500000");
  await chip(page, "E-wallet").click();
  await page.getByLabel("Nama akun").fill("GoPay");
  await expect(page.getByRole("switch", { name: "Ikut dihitung" })).toHaveAttribute("aria-checked", "true");
  await shoot(page, info.outputPath("tambah-akun.png"));
  await page.getByRole("switch", { name: "Ikut dihitung" }).click();
  await page.getByRole("button", { name: "Simpan akun" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "GoPay" })).toHaveText("GoPayE-wallet, tidak ikut dihitungRp500.000");
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  expect(files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables.Akun.at(-1)).toEqual(["GoPay", "ewallet", 500_000, at, false]);
  await page.goto("/app");
  await hero(page, "Aman dipakai hari ini", "Rp138.571");
  await shoot(page, info.outputPath("beranda.png"));

  await spend(page, "20000", "E-wallet");
  await expect(saved(page)).toContainText("Masih aman hari iniRp138.571");
  await shoot(page, info.outputPath("tercatat.png"));
  await home(page);
  await spend(page, "150000", "Cash");
  await expect(saved(page)).toContainText("Lewat dari jatah hari iniRp11.429Jatah hari berikutnya ikut menyesuaikan.");
  await shoot(page, info.outputPath("tercatat-lewat.png"));
  await home(page);
  await hero(page, "Lewat dari jatah hari ini", "Rp11.429");
  await expect(mascot(page)).toHaveCount(0);
  await expect(page.getByText("Jatah hari berikutnya ikut menyesuaikan.")).toBeVisible();
  await shoot(page, info.outputPath("beranda-lewat.png"));

  await nav(page, "Tagihan");
  await page.getByRole("button", { name: /^Bayar Internet,/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "M-Banking", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Bayar Rp150.000" }).click();
  await expect(page.getByText("Pembayaran Internet tercatat.")).toBeVisible();
  await nav(page, "Beranda");
  await hero(page, "Lewat dari jatah hari ini", "Rp11.429");

  await nav(page, "Lainnya");
  await page.getByRole("link", { name: /^Perkiraan gajian/ }).click();
  await expect(page.getByText("Dengan tanggal ini, jatah hari ini lewat Rp11.429.")).toBeVisible();
  await page.getByLabel("Tanggal").fill(shiftDay(today, 1));
  await expect(page.getByText("Aman dipakai hari ini jadi Rp2.635.000 dengan tanggal ini.")).toBeVisible();
  await page.getByRole("button", { name: "Simpan tanggal" }).click();
  await expect(page.getByText("Aman dipakai hari ini tetap Rp2.635.000 dengan tanggal ini.")).toBeVisible();
  await shoot(page, info.outputPath("perkiraan.png"));
  await page.goto("/app");
  await hero(page, "Aman dipakai hari ini", "Rp2.635.000");
  await expect(page.getByText("1 hari lagi ke gajian")).toBeVisible();

  await nav(page, "Tagihan");
  await page.getByRole("link", { name: "Tambah", exact: true }).click();
  await page.getByLabel("Nominal").fill("3000000");
  await page.getByLabel("Nama").fill("Kos");
  await page.getByRole("switch", { name: "Berulang" }).click();
  await page.getByLabel("Jatuh tempo").fill(today);
  await page.getByRole("button", { name: "Simpan tagihan" }).click();
  await expect(page.getByText("Belum dibayar sebelum gajian").locator("+ p")).toHaveText("Rp3.000.000");
  await expect(mascot(page)).toHaveCount(0);
  await nav(page, "Beranda");
  await hero(page, "Kurang sampai gajian", "Rp365.000");
});

test("dana kurang menjelaskan penyebabnya, dan transaksi hari ini tetap terlihat", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "kurang"), { bank: 940_000, cash: 100_000, rows: [spending("q1", 40_000, "M-Banking")], payday: 5, bills: [once("a", "Kos", 900_000, 2), once("b", "Listrik", 300_000, 3)] });
  await hero(page, "Kurang sampai gajian", "Rp200.000");
  await expect(page.getByText("5 hari lagi ke gajian")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Uang yang ada" })).toHaveText("Uang yang adaM-Banking dan CashRp1.000.000");
  await expect(page.getByRole("listitem").filter({ hasText: "Harus dibayar" })).toHaveText("Harus dibayar sebelum gajian2 tagihanRp1.200.000");
  await expect(page.getByRole("heading", { name: "Saldo" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Makan/ })).toBeVisible();
  await expect(mascot(page)).toHaveCount(0);
  await shoot(page, info.outputPath("kurang.png"));
  await spend(page, "10000", "Cash");
  await expect(saved(page)).toContainText("Kurang sampai gajianRp210.000");
  await home(page);
  await page.getByRole("link", { name: "Lihat tagihan" }).click();
  await expect(page).toHaveURL("/app/tagihan");
});

test("gajian lewat: bertanya, membuka gaji atau tanggal, dan tagihan hari ini tetap dipotong", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "gajian-telat"), { bank: 1_000_000, cash: 0, rows: [], payday: -2, bills: [once("a", "Listrik", 300_000, 0)] });
  await hero(page, "Aman dipakai hari ini", "Rp700.000");
  await expect(page.getByText("Perkiraan gajian sudah lewat")).toBeVisible();
  await expect(page.getByText(`Perkiraannya ${formatShortDate(shiftDay(today, -2))}. Catat gaji untuk memulai periode baru.`)).toBeVisible();
  await expect(mascot(page)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Tarik tunai" })).toHaveCount(0);
  await shoot(page, info.outputPath("gajian-lewat.png"));
  await page.getByRole("link", { name: "Belum, ubah tanggal" }).click();
  await expect(page.getByText("Sudah lewat 2 hari")).toBeVisible();
  await page.goto("/app");
  await page.getByRole("link", { name: "Catat gaji" }).click();
  await expect(chip(page, "Gaji")).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Nominal").fill("5000000");
  await page.getByLabel("Perkiraan gajian berikutnya").fill(shiftDay(today, 30));
  await page.getByRole("button", { name: "Simpan gaji" }).click();
  await expect(saved(page)).toContainText("Saldo M-BankingRp6.000.000");
  await home(page);
  await hero(page, "Aman dipakai hari ini", "Rp190.000");
  await expect(page.getByText("Gajian! Sisain dulu, baru jajan.")).toBeVisible();
  // Pintu biasa tidak membawa pilihan Gaji sebelumnya.
  await page.getByRole("link", { name: "Uang masuk" }).click();
  await expect(chip(page, "Gaji")).toHaveAttribute("aria-pressed", "false");
});

test("kurang dan gajian lewat sekaligus: angka kurang di atas, pertanyaan gaji lebih dulu", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "kurang-telat"), { bank: 100_000, cash: 0, rows: [], payday: -1, bills: [once("a", "Kos", 900_000, -3)] });
  await hero(page, "Kurang sampai gajian", "Rp800.000");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Apakah gaji sudah masuk?", "Yang bikin kurang", "Saldo", "Hari ini"]);
  await shoot(page, info.outputPath("kurang-lewat.png"));
});

test("tanpa perkiraan gajian: uang yang ada, ajakan mengisi, dan saldo setelah belanja", async ({ page, request }, info) => {
  await open(page, request, emailFor(info, "tanpa-tanggal"), { payday: null });
  await hero(page, "Uang yang ada", "Rp2.935.000");
  await shoot(page, info.outputPath("tanpa-perkiraan.png"));
  await spend(page, "10000", "Cash");
  await expect(saved(page)).toContainText("Saldo Cash di tanganRp465.000");
  await home(page);
  await page.getByRole("link", { name: "Isi perkiraan gajian untuk melihat jatah harian." }).click();
  await page.getByLabel("Tanggal").fill(shiftDay(today, 14));
  await expect(page.getByText(/^Aman dipakai hari ini jadi Rp/)).toBeVisible();
});

test("ucapan Si Sisa berganti sendiri, berhenti di yang terakhir, dan lanjut saat disentuh", async ({ page, request }, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, request, emailFor(info, "ucapan"), { payday: 2, rows: [] });
  await hero(page, "Aman dipakai hari ini", "Rp1.500.000");
  const bubble = mascot(page).locator("+ p");
  await expect(bubble).toHaveText("Masih aman. Jajan dikit boleh.");
  await expect(bubble).not.toHaveText("Masih aman. Jajan dikit boleh.", { timeout: 7_000 });
  const second = await bubble.textContent();
  await mascot(page).click();
  const third = (await bubble.textContent())!;
  expect([second, third].sort()).toEqual(["Belum jajan hari ini. Rekor?", "Kopi 25 ribu? Masih masuk."]);
  await page.waitForTimeout(5_500);
  await expect(bubble).toHaveText(third);
  await mascot(page).press("Enter");
  await expect(bubble).toHaveText("Masih aman. Jajan dikit boleh.");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(bubble).toHaveText("Masih aman. Jajan dikit boleh.", { timeout: 15_000 });
  await page.waitForTimeout(5_500);
  await expect(bubble).toHaveText("Masih aman. Jajan dikit boleh.");
});
