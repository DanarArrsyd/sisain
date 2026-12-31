import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { connectButton, emailFor, expectHome, login, readySheet, send } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const day = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const serial = Date.parse(day) / 86_400_000 + 25_569;
const id = (digit: number) => `00000000-0000-4000-8000-00000000000${digit}`;

async function table(request: APIRequestContext, email: string, tab: string): Promise<(string | number | boolean)[][]> {
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  return files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables[tab].slice(1);
}
const rows = async (request: APIRequestContext, email: string) =>
  (await table(request, email, "Transaksi")).map(([, , kind, amount, from, to, category]) => [kind, amount, from, to, category]);

const amount = (page: Page, label = "Nominal") => page.getByLabel(label, { exact: true });
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const hero = (page: Page, text: string) => expect(page.getByRole("heading", { name: "Uang yang ada" }).locator("+ p")).toHaveText(text);
const saved = (page: Page) => page.getByRole("status").filter({ hasText: "Tercatat!" });
const home = (page: Page) => page.getByRole("link", { name: "Ke Beranda" }).click();
const accountRow = (page: Page, name: string) => page.getByRole("listitem").filter({ hasText: name });
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1_200);
  await page.screenshot({ path });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
};
async function openAccounts(page: Page) {
  await page.getByRole("link", { name: "Lainnya" }).click();
  await page.getByRole("link", { name: /^Akun dan saldo/ }).click();
  await expect(page.getByRole("heading", { name: "Uang yang ada" })).toBeVisible();
}

test("angka uji potongan 2d dijalankan lewat app, cocok di Beranda dan di Sheet", async ({ page, request }, info) => {
  test.slow();
  const email = emailFor(info, "duad");
  await readySheet(page, email);
  // Baris 1 sampai 3 di docs/RULES.md.
  for (const entry of [
    { kind: "withdrawal", id: id(1), time: "00:01", amount: 500_000, from: "M-Banking", to: "Cash", fee: 0 },
    { kind: "expense", id: id(2), time: "00:02", amount: 25_000, category: "Makan", method: "Cash", from: "Cash", note: null },
    { kind: "expense", id: id(3), time: "00:03", amount: 40_000, category: "Makan", method: "QRIS", from: "M-Banking", note: null },
  ]) expect((await send(page.request, "/api/sheet/entry", { ...entry, date: day })).status()).toBe(200);
  await page.reload();
  await hero(page, "Rp2.935.000");

  await page.getByRole("link", { name: "Lainnya" }).click();
  await expect(page.getByRole("link", { name: /^Akun dan saldo/ })).toContainText("2 akun");
  await shoot(page, info.outputPath("lainnya.png"));
  await page.getByRole("link", { name: /^Akun dan saldo/ }).click();
  await page.getByRole("link", { name: "Tambah", exact: true }).click();
  await amount(page, "Saldo sekarang").fill("250000");
  await chip(page, "E-wallet").click();
  await expect(chip(page, "Paylater")).toHaveCount(0);
  await page.getByLabel("Nama akun").fill("GoPay");
  await shoot(page, info.outputPath("tambah-akun.png"));
  await page.getByRole("button", { name: "Simpan akun" }).click();
  await expect(accountRow(page, "GoPay")).toHaveText("GoPayE-walletRp250.000");
  expect((await table(request, email, "Akun")).at(-1)).toEqual(["GoPay", "ewallet", 250_000, serial, true]);

  await page.goto("/app");
  await hero(page, "Rp3.185.000");
  await shoot(page, info.outputPath("beranda.png"));
  await page.getByRole("link", { name: "Uang masuk" }).click();
  await expect(amount(page)).toBeFocused();
  await expect(chip(page, "Refund")).toHaveCount(0);
  await expect(page.getByRole("switch")).toHaveCount(0);
  await expect(chip(page, "Tidak tercatat")).toHaveCount(0);
  await page.keyboard.type("150000");
  await chip(page, "Jualan").click();
  await expect(chip(page, "M-Banking")).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Catatan").fill("Jual barang bekas");
  await amount(page).focus();
  await shoot(page, info.outputPath("uang-masuk.png"));
  await page.getByRole("button", { name: "Simpan uang masuk" }).click();
  await expect(saved(page)).toContainText("Jualan Rp150.000 masuk ke M-BankingSaldo M-BankingRp2.610.000");
  await home(page);

  await openAccounts(page);
  await page.getByRole("link", { name: "Pindah saldo" }).click();
  await chip(page, "100 rb").click();
  await page.getByLabel("Dari").selectOption("Cash");
  await expect(page.getByLabel("Ke").getByRole("option")).toHaveText(["M-Banking", "GoPay"]);
  await page.getByLabel("Dari").selectOption("M-Banking");
  await page.getByLabel("Ke").selectOption("GoPay");
  await page.getByLabel("Biaya admin").fill("1000");
  await shoot(page, info.outputPath("pindah.png"));
  await page.getByRole("button", { name: "Simpan pindahan" }).click();
  await expect(saved(page)).toContainText("Pindah Rp100.000 dari M-Banking ke GoPayBiaya admin Rp1.000Saldo GoPayRp350.000");
  await home(page);

  await openAccounts(page);
  await shoot(page, info.outputPath("saldo.png"));
  await page.getByRole("link", { name: "Cocokkan saldo" }).click();
  await expect(page.getByRole("button", { name: "Simpan penyesuaian" })).toBeDisabled();
  await amount(page, "Cash yang ada sekarang").fill("475000");
  await expect(page.getByRole("button", { name: "Saldo sudah cocok" })).toBeDisabled();
  await amount(page, "Cash yang ada sekarang").fill("450000");
  await expect(page.getByRole("listitem")).toHaveText([/Saldo di SisainRp475\.000/, /Uang asliRp450\.000/, /Selisih-Rp25\.000/]);
  await shoot(page, info.outputPath("cocokkan.png"));
  await page.getByRole("button", { name: "Simpan penyesuaian" }).click();
  await expect(saved(page)).toContainText("Saldo Cash disesuaikan -Rp25.000Saldo Cash di tanganRp450.000");
  await page.getByRole("button", { name: "Cocokkan lagi" }).click();
  await page.getByLabel("Akun", { exact: true }).selectOption("GoPay");
  await amount(page, "GoPay yang ada sekarang").fill("360000");
  await page.getByRole("button", { name: "Simpan penyesuaian" }).click();
  await expect(saved(page)).toContainText("Saldo GoPay disesuaikan +Rp10.000Saldo GoPayRp360.000");
  await home(page);
  await hero(page, "Rp3.319.000");
  for (const [name, balance] of [["M-Banking", "Rp2.509.000"], ["Cash di tangan", "Rp450.000"], ["GoPay", "Rp360.000"]] as const) {
    await expect(page.getByRole("list").first().getByRole("listitem").filter({ hasText: name })).toContainText(balance);
  }

  expect((await rows(request, email)).slice(3)).toEqual([
    ["Masuk", 150_000, "", "M-Banking", "Jualan"],
    ["Pindah", 100_000, "M-Banking", "GoPay", ""],
    ["Keluar", 1_000, "M-Banking", "", "Biaya admin"],
    ["Keluar", 25_000, "Cash", "", "Tidak tercatat"],
    ["Masuk", 10_000, "", "GoPay", "Tidak tercatat"],
  ]);
  expect((await table(request, email, "Kategori")).slice(3).map((row) => row.slice(0, 2))).toEqual([["Biaya admin", "keluar"], ["Tidak tercatat", "keluar"], ["Tidak tercatat", "masuk"]]);
  await page.reload();
  await hero(page, "Rp3.319.000");

  // Akun baru langsung bisa dipakai belanja.
  await page.getByRole("link", { name: "Catat", exact: true }).click();
  await chip(page, "10 rb").click();
  await chip(page, "Makan").click();
  await chip(page, "E-wallet").click();
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(saved(page)).toContainText("Saldo GoPayRp350.000");
});

test("Bonus dibuat sekali di Sheet lama, dan yang otomatis ada di balik Lainnya", async ({ page, request }, info) => {
  const email = emailFor(info, "bonus");
  await readySheet(page, email);
  for (const expected of ["Rp10.000", "Rp20.000"]) {
    await page.getByRole("link", { name: "Uang masuk" }).click();
    await amount(page).fill("10000");
    await page.getByRole("button", { name: "Simpan uang masuk" }).click();
    await expect(page.getByText("Pilih dari mana uangnya.")).toBeVisible();
    await chip(page, "Lainnya").click();
    await expect(chip(page, "Tidak tercatat")).toBeVisible();
    await chip(page, "Bonus").click();
    await chip(page, "Cash").click();
    await page.getByRole("button", { name: "Simpan uang masuk" }).click();
    await expect(saved(page)).toContainText(`Saldo Cash di tangan${expected}`);
    await home(page);
  }
  expect((await table(request, email, "Kategori")).filter(([name]) => name === "Bonus")).toEqual([["Bonus", "masuk", ""]]);
});

test("nama akun yang sama ditolak, dan jawaban yang hilang tidak membuat akun dobel", async ({ page, request }, info) => {
  const email = emailFor(info, "lenyap");
  await readySheet(page, email);
  await openAccounts(page);
  await page.getByRole("link", { name: "Tambah", exact: true }).click();
  await page.getByRole("button", { name: "Simpan akun" }).click();
  await expect(page.getByText("Pilih jenis akun.")).toBeVisible();
  await chip(page, "Bank").click();
  await page.getByRole("button", { name: "Simpan akun" }).click();
  await expect(page.getByText("Isi nama akun.")).toBeVisible();
  await page.getByLabel("Nama akun").fill("cash");
  await page.getByRole("button", { name: "Simpan akun" }).click();
  await expect(page.getByText("Nama ini sudah dipakai akun lain.")).toBeVisible();
  await page.getByLabel("Nama akun").fill("=1+1");
  await page.getByRole("button", { name: "Simpan akun" }).click();
  await expect(accountRow(page, "=1+1")).toBeVisible();

  const account = { name: "Jago", type: "bank", balance: 5_000 };
  const replies = await Promise.all(Array.from({ length: 4 }, () => send(page.request, "/api/sheet/account", account)));
  expect(replies.map((reply) => reply.status())).toContain(200);
  expect((await send(page.request, "/api/sheet/account", account)).status()).toBe(200);
  const other = await send(page.request, "/api/sheet/account", { ...account, balance: 1 });
  expect([other.status(), (await other.json()).invalid]).toEqual([422, "name"]);
  for (const [change, field] of [[{ type: "debt" }, "type"], [{ balance: -1 }, "balance"], [{ name: "" }, "name"]] as const) {
    expect((await (await send(page.request, "/api/sheet/account", { ...account, ...change })).json()).invalid).toBe(field);
  }
  expect((await table(request, email, "Akun")).map(([name]) => name)).toEqual(["M-Banking", "Cash", "=1+1", "Jago"]);
});

test("selisih yang sudah basi ditolak, dan saldonya dihitung ulang", async ({ page, request }, info) => {
  const email = emailFor(info, "basi");
  await readySheet(page, email);
  await openAccounts(page);
  await page.getByRole("link", { name: "Cocokkan saldo" }).click();
  await amount(page, "Cash yang ada sekarang").fill("30000");
  // Dari HP lain, saat form ini masih terbuka.
  const sale = { kind: "income", id: id(1), date: day, time: "00:01", amount: 20_000, to: "Cash", category: "Jualan", note: null };
  expect((await send(page.request, "/api/sheet/entry", sale)).status()).toBe(200);
  await page.getByRole("button", { name: "Simpan penyesuaian" }).click();
  await expect(page.getByText("Saldonya baru saja berubah. Periksa selisihnya lagi.")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Selisih" })).toContainText("+Rp10.000");
  expect(await rows(request, email)).toHaveLength(1);
  await page.getByRole("button", { name: "Simpan penyesuaian" }).click();
  await expect(saved(page)).toContainText("Saldo Cash di tanganRp30.000");
  expect((await rows(request, email)).at(-1)).toEqual(["Masuk", 10_000, "", "Cash", "Tidak tercatat"]);
});

test("uang masuk dan pindah masuk antrean saat offline, sedangkan cocokkan saldo menunggu", async ({ page, context, request }, info) => {
  const email = emailFor(info, "antre-dua");
  await readySheet(page, email);
  await openAccounts(page);
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await page.getByRole("link", { name: "Pindah saldo" }).click();
  await chip(page, "50 rb").click();
  await page.getByRole("button", { name: "Simpan pindahan" }).click();
  await expect(page.getByText("Tersimpan di HP. Dikirim saat online.")).toBeVisible();
  await page.goBack();
  await expect(accountRow(page, "Cash di tangan")).toContainText("Rp50.000");
  await page.getByRole("link", { name: "Cocokkan saldo" }).click();
  await amount(page, "Cash yang ada sekarang").fill("45000");
  await page.getByRole("button", { name: "Simpan penyesuaian" }).click();
  await expect(page.getByText(/^Masih ada transaksi yang belum terkirim\./)).toBeVisible();
  expect(await rows(request, email)).toEqual([]);
  await context.setOffline(false);
  await expect.poll(() => rows(request, email)).toEqual([["Pindah", 50_000, "M-Banking", "Cash", ""]]);
  await page.getByRole("button", { name: "Simpan penyesuaian" }).click();
  await expect(saved(page)).toContainText("Saldo Cash di tanganRp45.000");
  expect((await rows(request, email)).at(-1)).toEqual(["Keluar", 5_000, "Cash", "", "Tidak tercatat"]);
});

test.describe("dengan service worker", () => {
  test.use({ serviceWorkers: "allow" });
  test("semua form pencatatan bisa dibuka dari menu tanpa internet", async ({ page, context, request }, info) => {
    const email = emailFor(info, "menu-offline");
    await readySheet(page, email);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      while (!navigator.serviceWorker.controller) await new Promise((resolve) => setTimeout(resolve, 50));
    });
    await context.setOffline(true);
    await page.goto("/app");
    await page.getByRole("link", { name: "Uang masuk" }).click();
    await amount(page).fill("20000");
    await chip(page, "Jualan").click();
    await page.getByRole("button", { name: "Simpan uang masuk" }).click();
    await expect(page.getByText("Tersimpan di HP. Dikirim saat online.")).toBeVisible();
    await home(page);
    await hero(page, "Rp3.020.000");
    await openAccounts(page);
    await page.getByRole("link", { name: "Pindah saldo" }).click();
    await expect(page.getByRole("heading", { name: "Pindah antar akun" })).toBeVisible();
    await context.setOffline(false);
    await expect.poll(() => rows(request, email)).toEqual([["Masuk", 20_000, "", "M-Banking", "Jualan"]]);
  });
});

test("tambah akun lain di saldo awal menyimpan dua akun pertama lebih dulu", async ({ page, request }, info) => {
  const email = emailFor(info, "akun-lain");
  await login(page, email);
  await connectButton(page).click();
  await page.getByRole("link", { name: "Isi saldo awal" }).click({ timeout: 15_000 });
  await page.getByLabel("M-Banking").fill("3000000");
  await shoot(page, info.outputPath("saldo-awal.png"));
  await page.getByRole("button", { name: "Tambah akun lain" }).click();
  await amount(page, "Saldo sekarang").fill("75000");
  await chip(page, "Tunai").click();
  await page.getByLabel("Nama akun").fill("Celengan");
  await page.getByRole("button", { name: "Simpan akun" }).click();
  await expect(accountRow(page, "Celengan")).toContainText("Rp75.000");
  expect((await table(request, email, "Akun")).map(([name, type]) => [name, type])).toEqual([["M-Banking", "bank"], ["Cash", "tunai"], ["Celengan", "tunai"]]);
  await page.goto("/app");
  await expectHome(page);
  await hero(page, "Rp3.075.000");
});

test("dua akun: akun baru hanya masuk ke Sheet milik sesi, dan tanpa sesi ditolak", async ({ page, browser, baseURL, request }, info) => {
  test.slow();
  const [first, second] = [emailFor(info, "akun-milik-a"), emailFor(info, "akun-milik-b")];
  await readySheet(page, first);
  const other = await browser.newContext({ baseURL });
  await readySheet(await other.newPage(), second);
  const account = { name: "Jago", type: "bank", balance: 5_000 };
  const { userId } = await (await send(page.request, "/api/sheet/account", { ...account, name: "" })).json();
  const headers = { origin: "http://localhost:3100" };
  expect((await other.request.post("/api/sheet/account", { headers: { ...headers, "x-sisain-form-owner": userId }, data: account })).status()).toBe(409);
  expect((await send(other.request, "/api/sheet/account", { ...account, userId })).status()).toBe(200);
  expect([(await table(request, first, "Akun")).length, (await table(request, second, "Akun")).length]).toEqual([2, 3]);
  expect((await request.post("/api/sheet/account", { headers, data: account })).status()).toBe(401);
  expect((await page.request.post("/api/sheet/account", { headers: { origin: "https://jahat.test" }, data: account })).status()).toBe(403);
  await other.close();
});
