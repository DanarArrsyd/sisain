import { expect, test, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";
import { emailFor, loginAs, loginButton, readySheet } from "./helpers";

const fake = "http://127.0.0.1:54999/google";
const today = Math.floor((Date.now() + 7 * 3_600_000) / 86_400_000) + 25_569;

async function rows(request: APIRequestContext, email: string): Promise<[kind: string, amount: number, category: string][]> {
  const files = await (await request.get(`${fake}/files?email=${encodeURIComponent(email)}`)).json();
  return files.find(({ name }: { name: string }) => name === "Keuangan Danar").tables.Transaksi.slice(1).map((row: (string | number)[]) => [row[2], row[3], row[6]]);
}
const setAccounts = (request: APIRequestContext, email: string, cash: string) =>
  request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=Akun`, {
    data: [["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"], ["M-Banking", "bank", 3_000_000, today, true], [cash, "tunai", 0, today, true]],
  });

const chip = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const hero = (page: Page, text: string) => expect(page.getByRole("heading", { name: "Uang yang ada" }).locator("+ p")).toHaveText(text);
const saved = (page: Page) => page.getByRole("status").filter({ hasText: "Tercatat!" });
const onPhone = (page: Page) => page.getByText("Tersimpan di HP. Dikirim saat online.");
const unsentRows = (page: Page) => page.getByRole("listitem").filter({ hasText: "Belum terkirim" });

async function spend(page: Page, preset: string, method: string) {
  await page.getByRole("link", { name: "Catat", exact: true }).click();
  await chip(page, preset).click();
  await chip(page, "Makan").click();
  await chip(page, method).click();
  await page.getByRole("button", { name: "Simpan belanja" }).click();
}
const home = (page: Page) => page.getByRole("link", { name: "Ke Beranda" }).click();
const queued = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open("sisain");
        open.onsuccess = () => {
          const count = open.result.transaction("queue").objectStore("queue").count();
          count.onsuccess = () => {
            open.result.close();
            resolve(count.result);
          };
        };
      }),
  );
const shoot = async (page: Page, path: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1_300);
  await page.screenshot({ path });
};

test.describe("dengan service worker", () => {
  test.use({ serviceWorkers: "allow" });

  const installed = (page: Page) =>
    page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      while (!navigator.serviceWorker.controller) await new Promise((resolve) => setTimeout(resolve, 50));
    });

  test("app dibuka dan dipakai tanpa internet, lalu semuanya terkirim berurutan saat online", async ({ page, context, request }, info) => {
    const email = emailFor(info, "pesawat");
    await readySheet(page, email);
    await installed(page);
    await context.setOffline(true);

    // Halaman pertama masih dari server, dan kepindahannya ke Beranda sudah lewat halaman offline.
    await page.getByRole("link", { name: "Tarik tunai" }).click();
    await chip(page, "500 rb").click();
    await page.getByLabel("Biaya admin").fill("6500");
    await page.getByRole("button", { name: "Simpan tarik tunai" }).click();
    await expect(onPhone(page)).toBeVisible();
    await shoot(page, info.outputPath("tercatat-offline.png"));
    await home(page);
    await expect(page.getByText("Sedang offline. 1 transaksi dikirim saat online.")).toBeVisible();
    await hero(page, "Rp2.993.500");

    // Ditutup, lalu dibuka lagi tanpa internet.
    await page.close();
    const reopened = await context.newPage();
    await reopened.goto("/app");
    await hero(reopened, "Rp2.993.500");
    await spend(reopened, "20 rb", "Cash");
    await expect(saved(reopened)).toContainText("Saldo Cash di tanganRp480.000");
    await reopened.getByRole("button", { name: "Catat lagi" }).click();
    await chip(reopened, "50 rb").click();
    await chip(reopened, "Makan").click();
    await chip(reopened, "QRIS").click();
    await reopened.getByRole("button", { name: "Simpan belanja" }).click();
    await expect(saved(reopened)).toContainText("Saldo M-BankingRp2.443.500");
    await home(reopened);
    await expect(reopened.getByText("Sedang offline. 3 transaksi dikirim saat online.")).toBeVisible();
    await hero(reopened, "Rp2.923.500");
    // Tarik tunai dan biaya adminnya satu kejadian.
    await expect(unsentRows(reopened)).toHaveCount(3);
    await shoot(reopened, info.outputPath("beranda-offline.png"));
    expect(await reopened.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    expect(await rows(request, email)).toEqual([]);

    await context.setOffline(false);
    // Halamannya dimuat ulang saat online, jadi yang ditunggu adalah antreannya.
    await expect.poll(() => queued(reopened).catch(() => -1), { timeout: 15_000 }).toBe(0);
    await expect(unsentRows(reopened)).toHaveCount(0);
    await hero(reopened, "Rp2.923.500");
    expect(await rows(request, email)).toEqual([["Pindah", 500_000, ""], ["Keluar", 6_500, "Biaya admin"], ["Keluar", 20_000, "Makan"], ["Keluar", 50_000, "Makan"]]);
  });

  test("halaman lain menjelaskan butuh internet, dan form bisa dibuka langsung", async ({ page, context }, info) => {
    await readySheet(page, emailFor(info, "butuh"));
    await installed(page);
    await context.setOffline(true);
    await page.goto("/app/akun");
    await expect(page.getByText("Butuh internet untuk membuka halaman ini.")).toBeVisible();
    await shoot(page, info.outputPath("butuh-internet.png"));
    await home(page);
    await hero(page, "Rp3.000.000");
    await expect(page.getByText(/^Sedang offline\. Yang tampil adalah data terakhir pukul/)).toBeVisible();
    await page.goto("/app/tarik-tunai");
    await expect(page.getByRole("heading", { name: "Tarik tunai" })).toBeVisible();
    await context.setOffline(false);
    await page.goto("/app/akun");
    await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
  });

  test("tagihan bisa dilihat tanpa internet, dan yang butuh server menjelaskannya", async ({ page, context, request }, info) => {
    const email = emailFor(info, "tagihan-luring");
    await readySheet(page, email);
    await request.post(`${fake}/table?email=${encodeURIComponent(email)}&tab=Tagihan`, {
      data: [["id", "nama", "nominal", "tanggal_jatuh_tempo", "aktif"], ["b1", "Internet", 150_000, today, true]],
    });
    await installed(page);
    await page.reload();
    await expect(page.getByRole("link", { name: /^Internet/ })).toBeVisible({ timeout: 15_000 });
    await context.setOffline(true);
    await page.goto("/app/tagihan");
    await expect(page.getByText(/^Sedang offline\. Yang tampil/)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("link", { name: /^Internet/ })).toContainText("hari ini");
    await page.getByRole("link", { name: /^Internet/ }).click();
    await page.getByLabel("Nominal").fill("160000");
    await page.getByRole("button", { name: "Simpan perubahan" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Tidak ada internet. Tagihan belum tersimpan." })).toBeVisible();
    await page.getByRole("link", { name: "Batal" }).click();
    await expect(page.getByRole("link", { name: /^Internet/ })).toContainText("Rp150.000");
  });

  test("yang disimpan service worker tidak memuat data pengguna", async ({ page, context }, info) => {
    const email = emailFor(info, "cache");
    await readySheet(page, email, "7654321");
    await installed(page);
    for (const path of ["/app/lainnya", "/app/akun", "/app"]) await page.goto(path);
    const stored = await page.evaluate(async () => {
      const entries: { path: string; text: string }[] = [];
      for (const name of await caches.keys()) {
        const cache = await caches.open(name);
        for (const request of await cache.keys()) entries.push({ path: new URL(request.url).pathname, text: await (await cache.match(request))!.text() });
      }
      return entries;
    });
    expect(stored.length).toBeGreaterThan(5);
    expect(stored.filter(({ path }) => path !== "/app/offline" && !path.startsWith("/_next/static/"))).toEqual([]);
    for (const secret of [email, "7654321", "7.654.321", "Danar"]) expect(stored.filter(({ text }) => text.includes(secret)).map(({ path }) => path), secret).toEqual([]);

    // Setelah keluar, HP yang offline tidak menampilkan apa pun lagi.
    await page.goto("/app/akun");
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(loginButton(page)).toBeVisible();
    await context.setOffline(true);
    await page.goto("/app");
    await expect(page.getByText("Butuh internet untuk membuka halaman ini.")).toBeVisible();
  });
});

/** Offline dari dalam form, tanpa service worker. */
async function spendOffline(page: Page, context: BrowserContext, preset = "20 rb", method = "Cash") {
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await spend(page, preset, method);
  await expect(onPhone(page)).toBeVisible();
}

test("jawaban yang lama tidak menahan form, dan tetap menjadi satu baris", async ({ page, request }, info) => {
  const email = emailFor(info, "lemot");
  await readySheet(page, email);
  await page.route("**/api/sheet/entry", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 6_500));
    await route.continue();
  });
  await spend(page, "20 rb", "Cash");
  await expect(page.getByText("Tersimpan di HP. Dikirim lagi otomatis.")).toBeVisible({ timeout: 6_000 });
  expect(await queued(page)).toBe(1);
  await expect.poll(() => queued(page)).toBe(0);
  expect(await rows(request, email)).toHaveLength(1);
});

test("jawaban hilang setelah tertulis, lalu app dibuka lagi: tidak dobel", async ({ page, context, request }, info) => {
  const email = emailFor(info, "ditutup");
  await readySheet(page, email);
  await page.route("**/api/sheet/entry", async (route) => {
    await route.fetch();
    await route.abort("internetdisconnected");
  });
  await spend(page, "20 rb", "Cash");
  await expect(onPhone(page)).toBeVisible();
  expect(await rows(request, email)).toHaveLength(1);
  await page.close();
  const pages = await Promise.all([context.newPage(), context.newPage()]);
  await Promise.all(pages.map((tab) => tab.goto("/app")));
  for (const tab of pages) await hero(tab, "Rp2.980.000");
  await expect.poll(() => queued(pages[0]!)).toBe(0);
  expect(await rows(request, email)).toHaveLength(1);
});

test("dua tab mengirim antrean yang sama tanpa dobel", async ({ page, context, request }, info) => {
  const email = emailFor(info, "duatab");
  await readySheet(page, email);
  const second = await context.newPage();
  await second.goto("/app");
  await hero(second, "Rp3.000.000");
  await spendOffline(page, context);
  await context.setOffline(false);
  await Promise.all([page.goto("/app"), second.reload()]);
  await expect.poll(() => queued(page), { timeout: 15_000 }).toBe(0);
  for (const tab of [page, second]) await hero(tab, "Rp2.980.000");
  expect(await rows(request, email)).toHaveLength(1);
});

test("catatan yang ditolak tidak menahan yang lain, bisa dikirim lagi, dan bisa dihapus", async ({ page, context, request }, info) => {
  const email = emailFor(info, "ganti-nama");
  await readySheet(page, email);
  await spendOffline(page, context, "20 rb", "Cash");
  for (const [preset, method] of [["10 rb", "Cash"], ["50 rb", "QRIS"]] as const) {
    await page.getByRole("button", { name: "Catat lagi" }).click();
    await chip(page, preset).click();
    await chip(page, "Makan").click();
    await chip(page, method).click();
    await page.getByRole("button", { name: "Simpan belanja" }).click();
    await expect(onPhone(page)).toBeVisible();
  }
  await setAccounts(request, email, "Dompet");
  await context.setOffline(false);
  await expect.poll(async () => (await rows(request, email)).length, { timeout: 15_000 }).toBe(1);
  await page.goto("/app");
  await hero(page, "Rp2.950.000");
  await page.getByRole("link", { name: "2 transaksi tidak bisa dikirim dan belum dihitung." }).click();
  const refused = page.getByRole("listitem").filter({ hasText: 'Akun "Cash" tidak ada atau tipenya berubah di tab Akun.' });
  await expect(refused).toHaveCount(2);
  await shoot(page, info.outputPath("ditolak.png"));

  await refused.filter({ hasText: "Makan Rp10.000" }).getByRole("button", { name: "Hapus" }).click();
  const dialog = page.getByRole("dialog", { name: "Hapus Makan Rp10.000?" });
  await dialog.getByRole("button", { name: "Batal" }).click();
  await expect(refused).toHaveCount(2);
  await refused.filter({ hasText: "Makan Rp10.000" }).getByRole("button", { name: "Hapus" }).click();
  await dialog.getByRole("button", { name: "Hapus" }).click();
  await expect(refused).toHaveCount(1);

  await setAccounts(request, email, "Cash");
  await refused.getByRole("button", { name: "Kirim lagi" }).click();
  await expect(refused).toHaveCount(0);
  await expect.poll(() => rows(request, email)).toEqual([["Keluar", 50_000, "Makan"], ["Keluar", 20_000, "Makan"]]);
});

test("sesi habis: antrean menunggu pemiliknya, dan tidak terlihat atau terkirim oleh akun lain", async ({ page, context, request }, info) => {
  const [first, second] = [emailFor(info, "antre-a"), emailFor(info, "antre-b")];
  await readySheet(page, first);
  await spendOffline(page, context);
  // Sesinya habis lebih dulu, karena antrean langsung dikirim begitu online.
  await context.clearCookies({ name: /^sb-/ });
  await context.setOffline(false);
  await page.goto("/app");
  await expect(loginButton(page)).toBeVisible();
  expect(await queued(page)).toBe(1);

  await readySheet(page, second, "1000000");
  await hero(page, "Rp1.000.000");
  await expect(page.getByText(/belum terkirim|tidak bisa dikirim/i)).toHaveCount(0);
  expect([(await rows(request, first)).length, (await rows(request, second)).length, await queued(page)]).toEqual([0, 0, 1]);

  await page.goto("/app/akun");
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(page)).toBeVisible();
  await loginAs(context, first);
  await loginButton(page).click();
  await hero(page, "Rp2.980.000");
  await expect.poll(() => queued(page)).toBe(0);
  expect([(await rows(request, first)).length, (await rows(request, second)).length]).toEqual([1, 0]);
});

test("keluar dengan antrean berisi ditanyakan dulu, dan Batal tidak menghapus apa pun", async ({ page, context, request }, info) => {
  const email = emailFor(info, "keluar-antre");
  await readySheet(page, email);
  // Server gagal terus, jadi antreannya bertahan walaupun halamannya online.
  await context.route("**/api/sheet/entry", (route) => route.abort("connectionfailed"));
  await spend(page, "20 rb", "Cash");
  await expect(onPhone(page)).toBeVisible();
  await page.goto("/app/akun");
  await page.getByRole("button", { name: "Keluar" }).click();
  const dialog = page.getByRole("dialog", { name: "Keluar dari Sisain?" });
  await expect(dialog).toContainText("1 transaksi belum terkirim ke Google Sheet dan akan hilang.");
  await shoot(page, info.outputPath("keluar.png"));
  await dialog.getByRole("button", { name: "Batal" }).click();
  expect(await queued(page)).toBe(1);
  await page.getByRole("button", { name: "Keluar" }).click();
  await dialog.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(page)).toBeVisible();
  expect(await queued(page)).toBe(0);
  expect(await rows(request, email)).toEqual([]);
});
