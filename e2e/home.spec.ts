import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { emailFor, expectHome, loginButton, readySheet, send } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const header = ["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek"];
const today = Math.floor((Date.now() + 7 * 3_600_000) / 86_400_000) + 25_569;
type Cells = Record<string, string | number>;
const row = (values: Cells) => header.map((name) => values[name] ?? "");
const withdraw = { id: "a1", tanggal: today, jenis: "Pindah", nominal: 500_000, akun_asal: "M-Banking", akun_tujuan: "Cash", jam: 0.375, catatan: "Tarik tunai" };
const lunch = { id: "a2", tanggal: today, jenis: "Keluar", nominal: 25_000, akun_asal: "Cash", kategori: "Makan", metode: "Cash", jam: 0.5 };
const qris = { id: "a3", tanggal: today, jenis: "Keluar", nominal: 40_000, akun_asal: "M-Banking", kategori: "Makan", metode: "QRIS", jam: 0.5277777777777778 };

const typeInSheet = (request: APIRequestContext, email: string, rows: Cells[], columns = header) =>
  request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=Transaksi`, { data: [columns, ...rows.map(row)] });
async function sheetRows(request: APIRequestContext, email: string): Promise<(string | number)[][]> {
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  return files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables.Transaksi.slice(1);
}
const hero = (page: Page, amount: string) => expect(page.getByRole("heading", { name: "Uang yang ada" }).locator("+ p")).toHaveText(amount);

test("angka uji baris 1 sampai 3 dari Sheet tampil di Beranda", async ({ page, request }, info) => {
  const email = emailFor(info, "beranda");
  await readySheet(page, email);
  await hero(page, "Rp3.000.000");
  await expect(page.getByText("Belum jajan hari ini. Rekor?")).toBeVisible();
  await expect(page.getByText("Belum ada transaksi.")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath("kosong.png") });

  await typeInSheet(request, email, [withdraw, lunch, qris]);
  await page.reload();
  await hero(page, "Rp2.935.000");
  await expect(page.getByText("Rp2.460.000")).toBeVisible();
  await expect(page.getByText("Rp475.000")).toBeVisible();
  await expect(page.getByText("Makan hari ini 65 ribu. Kenyang?")).toBeVisible();
  const rows = page.getByRole("listitem").filter({ hasText: /Makan|Tarik/ });
  await expect(rows).toHaveText([/MakanQRIS, 12\.40-Rp40\.000/, /MakanCash, 12\.00-Rp25\.000/, /Tarik tunaiM-Banking ke Cash, 09\.00Rp500\.000/]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const bar = (await page.getByRole("navigation").boundingBox())!;
  expect([bar.x, bar.width, bar.y + bar.height]).toEqual([0, page.viewportSize()!.width, page.viewportSize()!.height]);
  await page.screenshot({ path: info.outputPath("beranda.png") });
});

test("baris tanpa ID diisi, baris salah ditandai dan tidak dihitung, lalu hilang setelah dibetulkan", async ({ page, request }, info) => {
  const email = emailFor(info, "bermasalah");
  await readySheet(page, email);
  await typeInSheet(request, email, [{ ...withdraw, id: "" }, { ...lunch, nominal: "" }, { ...qris, akun_asal: "Mbanking" }]);
  await page.reload();
  await hero(page, "Rp3.000.000");
  await page.getByRole("link", { name: "2 baris di Sheet perlu dicek dan belum dihitung." }).click();
  await expect(page.getByText("2 baris di Sheet belum dihitung.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Baris 3 Nominal kosong/ })).toHaveAttribute("href", /#gid=2&range=A3$/);
  await expect(page.getByText('Akun "Mbanking" tidak ada di daftar akun')).toBeVisible();
  await page.screenshot({ path: info.outputPath("dicek.png"), fullPage: true });

  const written = await sheetRows(request, email);
  expect(written[0]![0]).toMatch(/^[0-9a-f-]{36}$/);
  expect(written.map((cells) => cells[13])).toEqual(["", "Nominal kosong", 'Akun "Mbanking" tidak ada di daftar akun']);

  await typeInSheet(request, email, [withdraw, { ...lunch, cek: "Nominal kosong" }, qris]);
  await page.getByRole("button", { name: "Muat ulang" }).click();
  await expect(page.getByText("Semua baris di Sheet sudah dihitung.")).toBeVisible();
  expect((await sheetRows(request, email))[1]![13]).toBe("");
  await page.getByRole("link", { name: "Kembali" }).click();
  await hero(page, "Rp2.935.000");
});

test("sortir, edit, dan hapus di Sheet terbaca benar, dan ID tidak berubah", async ({ page, request }, info) => {
  const email = emailFor(info, "sortir");
  await readySheet(page, email);
  await typeInSheet(request, email, [qris, { ...lunch, nominal: 30_000 }, withdraw]);
  await page.reload();
  await hero(page, "Rp2.930.000");
  await typeInSheet(request, email, [withdraw, qris]);
  await page.reload();
  await hero(page, "Rp2.960.000");
  expect((await sheetRows(request, email)).map(([id]) => id)).toEqual(["a1", "a3"]);
});

test("data lama tetap tampil saat memuat dan saat gagal, lalu pulih", async ({ page }, info) => {
  await readySheet(page, emailFor(info, "lambat"));
  await hero(page, "Rp3.000.000");
  await page.reload();
  await expect(page.getByText(/^Diperbarui \d\d\.\d\d, memuat yang terbaru$/)).toBeVisible();
  await hero(page, "Rp3.000.000");
  await page.screenshot({ path: info.outputPath("memuat.png") });
  await expect(page.getByText("M-Banking dan Cash")).toBeVisible();

  await page.route("**/api/sheet/ledger", (route) => route.abort("internetdisconnected"));
  await page.reload();
  await expect(page.getByText(/^Sedang offline\. Yang tampil adalah data terakhir pukul \d\d\.\d\d\.$/)).toBeVisible();
  await hero(page, "Rp3.000.000");
  await page.unroute("**/api/sheet/ledger");

  await page.route("**/api/sheet/ledger", (route) => route.fulfill({ status: 502, body: "" }));
  await page.reload();
  await expect(page.getByText(/^Google Sheet tidak bisa dibaca\. Yang tampil adalah data terakhir pukul \d\d\.\d\d\.$/)).toBeVisible();
  await hero(page, "Rp3.000.000");
  await page.screenshot({ path: info.outputPath("gagal.png") });
  await page.unroute("**/api/sheet/ledger");
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText("M-Banking dan Cash")).toBeVisible();
});

test("kolom dan tab yang hilang disebutkan", async ({ page, request }, info) => {
  const email = emailFor(info, "kolom");
  await readySheet(page, email);
  await typeInSheet(request, email, [], header.map((name) => (name === "nominal" ? "jumlah" : name)));
  await page.reload();
  await expect(page.getByText("karena kolom nominal di tab Transaksi tidak ditemukan")).toBeVisible();
  await expect(page.getByRole("link", { name: "Buka Google Sheet" })).toBeVisible();
  expect(await sheetRows(request, email)).toEqual([]);
});

test("menu Lainnya membuka Sheet dan Akun Google", async ({ page }, info) => {
  await readySheet(page, emailFor(info, "menu"));
  await page.getByRole("link", { name: "Lainnya" }).click();
  await expect(page.getByRole("heading", { name: "Lainnya" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Lainnya" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: /Buka Google Sheet/ })).toHaveAttribute("href", /docs\.google\.com\/spreadsheets\/d\//);
  await page.screenshot({ path: info.outputPath("lainnya.png") });
  await page.getByRole("link", { name: "Akun Google" }).click();
  await page.getByRole("link", { name: "Kembali" }).click();
  await page.getByRole("link", { name: "Beranda" }).click();
  await expectHome(page);
});

const savedUsers = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open("sisain");
        open.onupgradeneeded = () => open.result.createObjectStore("snapshots");
        open.onsuccess = () => {
          const count = open.result.transaction("snapshots").objectStore("snapshots").count();
          count.onsuccess = () => {
            open.result.close();
            resolve(count.result);
          };
        };
      }),
  );

test("satu HP dua akun: data tidak tercampur, dan dihapus saat keluar", async ({ page, context }, info) => {
  await readySheet(page, emailFor(info, "hp-a"), "7000000");
  await hero(page, "Rp7.000.000");
  await expect.poll(() => savedUsers(page)).toBe(1);
  await page.goto("/app/akun");
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(page)).toBeVisible();
  expect(await savedUsers(page)).toBe(0);

  await readySheet(page, emailFor(info, "hp-b"), "1000000");
  await hero(page, "Rp1.000.000");
  await expect(page.getByText("7.000.000")).toHaveCount(0);

  const response = await send(context.request, "/api/sheet/ledger");
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect((await response.json()).ledger.accounts[0].openingBalance).toBe(1_000_000);
});

type Saved = [userId: string, openingBalance: number];
async function savedBalances(page: Page): Promise<Saved[]> {
  return page.evaluate(
    () =>
      new Promise<Saved[]>((resolve) => {
        const open = indexedDB.open("sisain");
        open.onsuccess = () => {
          const store = open.result.transaction("snapshots").objectStore("snapshots");
          const keys = store.getAllKeys();
          const all = store.getAll();
          all.onsuccess = () => {
            open.result.close();
            resolve(all.result.map((saved, index) => [String(keys.result[index]), saved.ledger.accounts[0].openingBalance]));
          };
        };
      }),
  );
}

test("tab lama tidak menampilkan atau menyimpan data akun lain saat sesinya berganti", async ({ page, context, browser }, info) => {
  await readySheet(page, emailFor(info, "tab-a"), "7000000");
  await hero(page, "Rp7.000.000");
  await expect.poll(() => savedUsers(page)).toBe(1);
  const before = await savedBalances(page);
  const other = await browser.newContext();
  await readySheet(await other.newPage(), emailFor(info, "tab-b"), "1000000");

  // Sesi berganti tanpa layar masuk, jadi hanya pemeriksaan pemilik jawaban yang bisa mencegahnya.
  await context.clearCookies({ name: /^sb-/ });
  await context.addCookies((await other.cookies()).filter(({ name }) => name.startsWith("sb-")));
  await page.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 120_000;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await hero(page, "Rp1.000.000");
  await expect(page.getByText("7.000.000")).toHaveCount(0);
  const { userId } = await (await context.request.post("/api/sheet/ledger", { headers: { origin: "http://localhost:3100" } })).json();
  expect(userId).not.toBe(before[0]![0]);
  await expect.poll(() => savedBalances(page)).toEqual([[userId, 1_000_000]]);
  await other.close();
});

test("data di HP dihapus saat sesi habis, dan tab lain ikut keluar", async ({ page, context }, info) => {
  await readySheet(page, emailFor(info, "habis"), "7000000");
  await expect.poll(() => savedUsers(page)).toBe(1);
  await context.clearCookies({ name: /^sb-/ });
  await page.goto("/app");
  await expect(loginButton(page)).toBeVisible();
  await expect.poll(() => savedUsers(page)).toBe(0);

  await readySheet(page, emailFor(info, "habis-dua"), "2000000");
  const second = await context.newPage();
  await second.goto("/app/akun");
  await second.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(second)).toBeVisible();
  await expect(loginButton(page)).toBeVisible();
  expect(await savedUsers(page)).toBe(0);
});

test("jawaban gagal milik sesi lain juga membuang data akun lama", async ({ page, context, browser, request }, info) => {
  await readySheet(page, emailFor(info, "lama"), "7000000");
  await expect.poll(() => savedUsers(page)).toBe(1);
  const other = await browser.newContext();
  const email = emailFor(info, "tanpa-akses");
  await readySheet(await other.newPage(), email, "1000000");
  await request.get(`${fake}/change?email=${encodeURIComponent(email)}&change=revoke`);

  await context.clearCookies({ name: /^sb-/ });
  await context.addCookies((await other.cookies()).filter(({ name }) => name.startsWith("sb-")));
  await page.evaluate(() => {
    const now = Date.now;
    Date.now = () => now() + 120_000;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("heading", { name: "Koneksi Google terputus" })).toBeVisible();
  await expect.poll(() => savedUsers(page)).toBe(0);
  await other.close();
});

test("pembacaan yang masih berjalan tidak menyimpan data setelah keluar di tab lain", async ({ page, context }, info) => {
  await readySheet(page, emailFor(info, "lambat-keluar"), "7000000");
  await expect.poll(() => savedUsers(page)).toBe(1);
  const second = await context.newPage();
  await second.goto("/app/akun");

  // Ditahan sampai tab lain selesai keluar, sementara Beranda di tab ini sudah ditinggalkan.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const reply = await send(context.request, "/api/sheet/ledger");
  const body = await reply.json();
  await page.route("**/api/sheet/ledger", async (route) => {
    await held;
    await route.fulfill({ json: body });
  });
  await page.reload();
  await expect(page.getByText(/memuat yang terbaru$/)).toBeVisible();
  await page.getByRole("link", { name: "Lainnya" }).click();
  await expect(page.getByRole("heading", { name: "Lainnya" })).toBeVisible();

  await second.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(second)).toBeVisible();
  await expect.poll(() => savedUsers(second)).toBe(0);
  const finished = page.waitForResponse("**/api/sheet/ledger");
  release();
  await finished;
  await page.waitForTimeout(500);
  expect(await savedUsers(second)).toBe(0);
});

test("catatan tidak bisa dibaca tanpa login atau dari situs lain", async ({ page, request }, info) => {
  await readySheet(page, emailFor(info, "tertutup"));
  expect((await request.post("/api/sheet/ledger", { headers: { origin: "http://localhost:3100" } })).status()).toBe(401);
  expect((await page.request.post("/api/sheet/ledger", { headers: { origin: "https://jahat.test" } })).status()).toBe(403);
});

for (const [amount, text] of [["3000000", "Rp3.000.000"], ["888888888", "Rp888.888.888"], ["8888888888", "Rp8.888.888.888"]] as const) {
  test(`saldo ${text} muat di dalam margin`, async ({ page }, info) => {
    await readySheet(page, emailFor(info, `muat${amount.length}`), amount);
    await hero(page, text);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, page.viewportSize()!.width]) {
      await page.setViewportSize({ width, height: 640 });
      const right = await page.getByRole("heading", { name: "Uang yang ada" }).locator("+ p").evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().right;
      });
      expect(right).toBeLessThanOrEqual(width - 19);
    }
  });
}
