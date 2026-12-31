import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { emailFor, expectHome, login, loginAs, loginButton, readySheet, send as sendTo } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const url = "/api/sheet/entry";
const headers = { origin: "http://localhost:3100" };
const today = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const serial = Date.parse(today) / 86_400_000 + 25_569;
const id = "00000000-0000-4000-8000-000000000001";
const lunch = { kind: "expense", id, date: today, time: "12:00", amount: 25_000, category: "Makan", method: "Cash", from: "Cash", note: null };
const withdrawal = { kind: "withdrawal", id, date: today, time: "09:00", amount: 500_000, from: "M-Banking", to: "Cash", fee: 6_500 };

async function table(request: APIRequestContext, email: string, tab: string): Promise<(string | number)[][]> {
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  return files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables[tab].slice(1);
}
const rows = async (request: APIRequestContext, email: string) =>
  (await table(request, email, "Transaksi")).map(([, date, kind, amount, from, to, category, method]) => [date, kind, amount, from, to, category, method]);

const send = (request: APIRequestContext, data: unknown) => sendTo(request, url, data);

const amount = (page: Page) => page.getByLabel("Nominal");
const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const recorded = (page: Page) => page.getByRole("heading", { name: "Tercatat!" });
const hero = (page: Page, text: string) => expect(page.getByRole("heading", { name: "Uang yang ada" }).locator("+ p")).toHaveText(text);
const openRecord = async (page: Page) => {
  await page.getByRole("link", { name: "Catat", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Catat belanja" })).toBeVisible();
};
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1_200);
  await page.screenshot({ path });
};
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);

test("angka uji baris 1 sampai 3 dicatat lewat app, cocok di Beranda dan di Sheet", async ({ page, request }, info) => {
  const email = emailFor(info, "catat");
  await readySheet(page, email);

  await page.getByRole("link", { name: "Tarik tunai" }).click();
  await expect(amount(page)).toBeFocused();
  await chip(page, "500 rb").click();
  await expect(page.getByRole("listitem")).toHaveText([/M-BankingRp2\.500\.000/, /Cash di tanganRp500\.000/]);
  await shoot(page, info.outputPath("tarik-tunai.png"));
  await noOverflow(page);
  await page.getByRole("button", { name: "Simpan tarik tunai" }).click();
  await expect(recorded(page)).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Tarik tunai Rp500.000 dari M-BankingSaldo Cash di tanganRp500.000");
  await page.getByRole("link", { name: "Ke Beranda" }).click();
  await hero(page, "Rp3.000.000");

  await openRecord(page);
  await expect(amount(page)).toBeFocused();
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(chip(page, "E-wallet")).toHaveCount(0);
  await expect(chip(page, "Paylater")).toHaveCount(0);
  await page.keyboard.type("25000");
  await expect(amount(page)).toHaveValue("25.000");
  await expect(chip(page, "Cash")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[aria-pressed="true"]')).toHaveCount(1);
  await chip(page, "Makan").click();
  await shoot(page, info.outputPath("catat.png"));
  await noOverflow(page);
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByRole("status")).toContainText("Makan Rp25.000 pakai CashSaldo Cash di tanganRp475.000");
  await shoot(page, info.outputPath("tercatat.png"));

  await page.getByRole("button", { name: "Catat lagi" }).click();
  await expect(amount(page)).toBeFocused();
  await expect(amount(page)).toHaveValue("0");
  await amount(page).fill("40000");
  await chip(page, "Makan").click();
  await chip(page, "QRIS").click();
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByRole("status")).toContainText("Saldo M-BankingRp2.460.000");
  await page.getByRole("link", { name: "Ke Beranda" }).click();
  await hero(page, "Rp2.935.000");
  await expect(page.getByText("Rp475.000")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Tarik tunai" })).toContainText("M-Banking ke Cash");
  await shoot(page, info.outputPath("beranda.png"));
  await noOverflow(page);

  expect(await rows(request, email)).toEqual([
    [serial, "Pindah", 500_000, "M-Banking", "Cash", "", ""],
    [serial, "Keluar", 25_000, "Cash", "", "Makan", "Cash"],
    [serial, "Keluar", 40_000, "M-Banking", "", "Makan", "QRIS"],
  ]);
  await page.reload();
  await hero(page, "Rp2.935.000");
  await openRecord(page);
  await expect(chip(page, "QRIS")).toHaveAttribute("aria-pressed", "true");
});

test("biaya admin menjadi baris kedua di grup yang sama, dan kategorinya dibuat sekali", async ({ page, request }, info) => {
  const email = emailFor(info, "biaya");
  await readySheet(page, email);
  for (const expected of ["Rp500.000", "Rp1.000.000"]) {
    await page.getByRole("link", { name: "Tarik tunai", exact: true }).click();
    await amount(page).fill("500000");
    await page.getByLabel("Biaya admin").fill("6500");
    await page.getByRole("button", { name: "Simpan tarik tunai" }).click();
    await expect(page.getByRole("status")).toContainText(`Biaya admin Rp6.500Saldo Cash di tangan${expected}`);
    await page.getByRole("link", { name: "Ke Beranda" }).click();
  }
  await hero(page, "Rp2.987.000");
  const written = await table(request, email, "Transaksi");
  expect(written.map(([, , kind, value, , , category]) => [kind, value, category])).toEqual([["Pindah", 500_000, ""], ["Keluar", 6_500, "Biaya admin"], ["Pindah", 500_000, ""], ["Keluar", 6_500, "Biaya admin"]]);
  expect(written[0]![10]).toBe(written[1]![10]);
  expect(written[0]![10]).not.toBe(written[2]![10]);
  expect((await table(request, email, "Kategori")).filter(([name]) => name === "Biaya admin")).toEqual([["Biaya admin", "keluar", ""]]);
});

test("isian yang salah disebut di form dan tidak terkirim", async ({ page, request }, info) => {
  const email = emailFor(info, "salah");
  await readySheet(page, email);
  await openRecord(page);
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByText("Isi nominal lebih dari Rp0.")).toBeVisible();
  await shoot(page, info.outputPath("salah.png"));
  await chip(page, "10 rb").click();
  await expect(page.getByText("Isi nominal lebih dari Rp0.")).toHaveCount(0);
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByText("Pilih kategori.")).toBeVisible();
  await chip(page, "Makan").click();
  await page.getByRole("button", { name: "Tambah detail" }).click();
  await page.getByLabel("Tanggal dan jam").fill("2020-01-01T10:00");
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByText("Sebelum tanggal saldo awal Cash.")).toBeVisible();
  await page.getByLabel("Tanggal dan jam").fill(`${today}T00:05`);
  await page.getByLabel("Catatan").fill("=1+1");
  await shoot(page, info.outputPath("detail.png"));
  await noOverflow(page);
  expect(await rows(request, email)).toEqual([]);
  await expect(page.getByText("Saldo Cash di tangan akan menjadi -Rp10.000.")).toBeVisible();
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByRole("status")).toContainText("-Rp10.000");
  await shoot(page, info.outputPath("minus.png"));
  const [written] = await table(request, email, "Transaksi");
  expect([written![8], written![12]]).toEqual([5 / 1_440, "=1+1"]);
});

test("kategori tersering tampil di depan, sisanya di balik Lainnya", async ({ page, request }, info) => {
  const email = emailFor(info, "kategori");
  await readySheet(page, email);
  const names = ["Makan", "Transport", "Belanja", "Kos", "Tagihan", "Biaya admin"];
  await request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=Kategori`, { data: [["nama", "arah", "budget"], ...names.map((name) => [name, "keluar", ""]), ["Gaji", "masuk", ""]] });
  expect((await send(page.request, { ...lunch, category: "Kos" })).status()).toBe(200);
  await page.reload();
  await expect(page.getByRole("listitem").filter({ hasText: "Kos" })).toBeVisible();
  await openRecord(page);
  const chips = page.getByRole("group", { name: "Untuk apa" }).getByRole("button");
  await expect(chips).toHaveText(["Kos", "Makan", "Transport", "Lainnya"]);
  await shoot(page, info.outputPath("kategori.png"));
  await chips.last().click();
  await expect(chips).toHaveText(["Kos", "Makan", "Transport", "Belanja", "Tagihan", "Biaya admin"]);
});

test("server menolak isian yang salah tanpa menulis apa pun", async ({ page, request }, info) => {
  const email = emailFor(info, "tolakan");
  await readySheet(page, email);
  const tomorrow = new Date(Date.parse(today) + 86_400_000).toISOString().slice(0, 10);
  for (const [change, field] of [
    [{ amount: 0 }, "amount"], [{ amount: 1.5 }, "amount"], [{ category: "" }, "category"], [{ category: "Jualan" }, "category"], [{ from: "Orang lain" }, "from"],
    [{ date: tomorrow }, "date"], [{ date: "2020-01-01" }, "date"], [{ id: "a1" }, "entry"], [{ note: "a".repeat(201) }, "note"],
  ] as const) {
    const response = await send(page.request, { ...lunch, ...change });
    expect([response.status(), (await response.json()).invalid], JSON.stringify(change)).toEqual([422, field]);
  }
  expect((await send(page.request, "bukan json")).status()).toBe(422);
  expect(await rows(request, email)).toEqual([]);
});

test("kiriman ulang dan bersamaan tetap satu kejadian, dan isi berbeda ditolak", async ({ page, request }, info) => {
  const email = emailFor(info, "ulang");
  await readySheet(page, email);
  await page.waitForLoadState("networkidle");
  const replies = await Promise.all(Array.from({ length: 5 }, () => send(page.request, withdrawal)));
  const statuses = replies.map((reply) => reply.status());
  expect(statuses).toContain(200);
  expect(statuses.every((status) => status === 200 || status === 409)).toBe(true);
  const again = await send(page.request, withdrawal);
  expect(again.status()).toBe(200);
  expect(again.headers()["cache-control"]).toContain("no-store");
  expect((await again.json()).ledger.transactions).toHaveLength(2);
  const different = await send(page.request, { ...withdrawal, amount: 1 });
  expect([different.status(), (await different.json()).error]).toEqual([409, "conflict"]);
  expect(await rows(request, email)).toHaveLength(2);
});

test("ketukan ganda di form hanya menyimpan satu baris", async ({ page, request }, info) => {
  const email = emailFor(info, "lambat-ganda");
  await readySheet(page, email);
  await openRecord(page);
  await chip(page, "10 rb").click();
  await chip(page, "Makan").click();
  await page.getByRole("button", { name: "Simpan belanja" }).dblclick();
  await expect(recorded(page)).toBeVisible({ timeout: 15_000 });
  expect(await rows(request, email)).toHaveLength(1);
});

test("jawaban Google yang hilang setelah tertulis tetap dianggap tersimpan", async ({ page, request }, info) => {
  const email = emailFor(info, "telan");
  await readySheet(page, email);
  const reply = await send(page.request, withdrawal);
  expect([reply.status(), (await reply.json()).state]).toEqual([200, "ready"]);
  expect(await rows(request, email)).toHaveLength(2);
});

test("Google gagal: tidak ada baris yang tertulis separuh, dan catatannya dikirim lagi dari HP", async ({ page, request }, info) => {
  const email = emailFor(info, "tolak");
  await readySheet(page, email);
  await page.getByRole("link", { name: "Tarik tunai" }).click();
  await chip(page, "500 rb").click();
  await page.getByLabel("Biaya admin").fill("6500");
  await page.getByRole("button", { name: "Simpan tarik tunai" }).click();
  await expect(page.getByText("Tersimpan di HP. Dikirim lagi otomatis.")).toBeVisible();
  expect([await rows(request, email), (await table(request, email, "Kategori")).length]).toEqual([[], 3]);
  await page.getByRole("link", { name: "Ke Beranda" }).click();
  await hero(page, "Rp2.993.500");
  await expect.poll(async () => (await rows(request, email)).length).toBe(2);
  await expect(page.getByText("Belum terkirim")).toHaveCount(0);
  await hero(page, "Rp2.993.500");
});

test("HP yang menolak menyimpan: form mengatakan belum tersimpan, isian tetap ada, lalu bisa disimpan lagi", async ({ page, context, request }, info) => {
  const email = emailFor(info, "sinyal");
  await readySheet(page, email);
  await openRecord(page);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...values: Parameters<typeof put>) {
      if (this.name === "queue") throw new DOMException("penuh", "QuotaExceededError");
      return put.apply(this, values);
    };
  });
  await chip(page, "10 rb").click();
  await chip(page, "Makan").click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByText(/^Tidak ada internet\. Catatan belum tersimpan\./)).toBeVisible();
  await shoot(page, info.outputPath("gagal.png"));
  await expect(amount(page)).toHaveValue("10.000");
  await context.setOffline(false);
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(recorded(page)).toBeVisible();
  expect(await rows(request, email)).toHaveLength(1);
});

test("pembacaan yang dimulai sebelum menyimpan tidak menghapus catatan baru dari layar", async ({ page }, info) => {
  await readySheet(page, emailFor(info, "balapan"));
  await page.waitForLoadState("networkidle");
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let holding = true;
  await page.route("**/api/sheet/ledger", async (route) => {
    if (!holding) return route.continue();
    holding = false;
    const response = await route.fetch();
    await held;
    await route.fulfill({ response });
  });
  await page.reload();
  await expect(page.getByText(/memuat yang terbaru$/)).toBeVisible();
  await openRecord(page);
  await chip(page, "100 rb").click();
  await chip(page, "Makan").click();
  await chip(page, "QRIS").click();
  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(recorded(page)).toBeVisible();
  release();
  await page.waitForTimeout(800);
  await page.getByRole("link", { name: "Ke Beranda" }).click();
  await hero(page, "Rp2.900.000");
});

test("form yang dibuka langsung kembali ke Beranda", async ({ page }, info) => {
  await readySheet(page, emailFor(info, "langsung"));
  for (const path of ["/app/catat", "/app/tarik-tunai"]) {
    await page.goto(path);
    await expectHome(page);
  }
});

test("dua akun: catatan hanya masuk ke Sheet milik sesi, dan tanpa sesi ditolak", async ({ page, browser, baseURL, request }, info) => {
  const first = emailFor(info, "akun-a");
  const second = emailFor(info, "akun-b");
  await readySheet(page, first);
  const other = await browser.newContext({ baseURL });
  const otherPage = await other.newPage();
  await readySheet(otherPage, second, "1000000");
  const target = (await (await request.get(`${fake}/files?email=${encodeURIComponent(first)}`)).json()).find(({ name }: { name: string }) => name === "Keuangan Danar").id;

  const reply = await send(otherPage.request, { ...lunch, spreadsheetId: target, userId: "akun-a" });
  const body = await reply.json();
  expect([reply.status(), body.spreadsheetId === target]).toEqual([200, false]);
  expect([(await rows(request, first)).length, (await rows(request, second)).length]).toEqual([0, 1]);
  // ID yang sama di dua akun tidak saling mengganggu.
  expect((await send(page.request, lunch)).status()).toBe(200);

  // Tanpa pemilik form, atau dengan pemilik lain, tidak ada yang ditulis.
  for (const owner of [undefined, body.userId]) {
    const refused = await page.request.post(url, { headers: { ...headers, ...(owner && { "x-sisain-form-owner": owner }) }, data: { ...lunch, id: id.replace(/1$/, "2") } });
    expect([refused.status(), (await refused.json()).error]).toEqual([409, "other-user"]);
  }
  expect((await rows(request, first)).length).toBe(1);

  expect((await request.post(url, { headers, data: lunch })).status()).toBe(401);
  expect((await page.request.post(url, { headers: { origin: "https://jahat.test" }, data: lunch })).status()).toBe(403);
  await other.close();
});

test("form di tab lama tidak menulis ke Sheet akun yang baru masuk", async ({ page, context, request }, info) => {
  const first = emailFor(info, "tab-lama");
  const second = emailFor(info, "tab-baru");
  await readySheet(page, second);
  await page.goto("/app/akun");
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(page)).toBeVisible();
  await readySheet(page, first);
  await openRecord(page);
  await chip(page, "10 rb").click();
  await chip(page, "Makan").click();

  // Sesi berganti tanpa layar masuk, jadi tab lama tidak sempat diberi tahu.
  const other = await context.browser()!.newContext({ baseURL: info.project.use.baseURL });
  const otherPage = await other.newPage();
  await loginAs(other, second);
  await otherPage.goto("/app");
  await loginButton(otherPage).click();
  await expectHome(otherPage);
  await context.addCookies(await other.cookies());

  await page.getByRole("button", { name: "Simpan belanja" }).click();
  await expect(page.getByRole("heading", { name: "Catat belanja" })).toHaveCount(0);
  await expect(recorded(page)).toHaveCount(0);
  expect([await rows(request, first), await rows(request, second)]).toEqual([[], []]);
  await other.close();
});

test("akun tanpa Sheet tidak bisa menyimpan", async ({ page }, info) => {
  await login(page, emailFor(info, "belum"));
  const reply = await send(page.request, lunch);
  expect([reply.status(), (await reply.json()).error]).toEqual([409, "not-ready"]);
});
