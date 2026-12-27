import { expect, test, type Page } from "@playwright/test";
import { emailFor, readySheet } from "./helpers";

const loading = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

/** Menahan isi halaman, seperti jaringan lambat. Prefetch tetap jalan karena app mengambilnya lebih dulu. */
async function holdPage(page: Page, path: string) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      if (!route.request().headers()["next-router-prefetch"]) await held;
      await route.continue();
    },
  );
  return release;
}

test("pindah menu langsung menampilkan judul tujuan dan ikon memuat", async ({ page }, info) => {
  await readySheet(page, emailFor(info, "pindah"));
  await page.waitForLoadState("networkidle");
  const release = await holdPage(page, "/app/lainnya");
  await page.getByRole("link", { name: "Lainnya" }).click();
  await expect(page.getByRole("heading", { name: "Lainnya" })).toBeVisible({ timeout: 1_000 });
  await expect(page.getByRole("link", { name: "Lainnya" })).toHaveAttribute("aria-current", "page");
  await expect(loading(page, "Memuat")).toBeVisible();
  // Ikon muncul setelah jeda singkat, jadi screenshot menunggu sampai terisi sebagian.
  await page.waitForTimeout(700);
  const original = page.viewportSize()!;
  for (const [width, height, size] of [[320, 568, 48], [360, 640, 54], [390, 844, 58.5], [430, 932, 60]] as const) {
    await page.setViewportSize({ width, height });
    const icon = (await loading(page, "Memuat").locator("> span").boundingBox())!;
    expect(icon.width).toBeCloseTo(size, 0);
    expect(icon.x + icon.width / 2).toBeCloseTo(width / 2, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.screenshot({ path: info.outputPath(`pindah-${width}.png`) });
  }
  await page.setViewportSize(original);
  await expect(loading(page, "Koneksi lambat, masih memuat")).toBeVisible({ timeout: 8_000 });
  release();
  await expect(page.getByRole("link", { name: "Akun Google" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);

  const releaseHome = await holdPage(page, "/app");
  await page.getByRole("link", { name: "Beranda" }).click();
  await expect(loading(page, "Memuat")).toBeVisible();
  await expect(page.getByRole("navigation")).toBeVisible();
  releaseHome();
  await expect(page.getByRole("heading", { name: "Uang yang ada" })).toBeVisible();
});

test("pembacaan pertama tanpa data tersimpan menampilkan ikon, dan diam saat gerak dikurangi", async ({ page, browser, baseURL }, info) => {
  await readySheet(page, emailFor(info, "pertama"));
  const fresh = await browser.newContext({ baseURL, viewport: page.viewportSize(), reducedMotion: "reduce", storageState: await page.context().storageState() });
  const second = await fresh.newPage();
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await second.route("**/api/sheet/ledger", async (route) => {
    await held;
    await route.continue();
  });
  await second.goto("/app");
  await expect(loading(second, "Membaca Google Sheet")).toBeVisible();
  expect(await loading(second, "Membaca").evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
  await second.screenshot({ path: info.outputPath("pertama.png") });
  release();
  await expect(second.getByText("Rp3.000.000").first()).toBeVisible();
  await expect(second.getByRole("status")).toHaveCount(0);
  await fresh.close();
});

type Frame = { time: number; fill: number | null; fading: boolean; content: boolean };

/** Mencatat isian ikon di setiap frame. fill 1 berarti penuh, null berarti ikon tidak tampil. */
const record = (page: Page, content: string) =>
  page.evaluate((text) => {
    const frames: Frame[] = [];
    Object.assign(window, { frames });
    const step = () => {
      const status = document.querySelector('[role="status"]');
      const layer = status?.querySelector('[class*="window"]');
      const matrix = layer ? new DOMMatrix(getComputedStyle(layer).transform) : null;
      const height = layer?.clientHeight ?? 1;
      frames.push({
        time: performance.now(),
        fill: matrix ? 1 - matrix.m42 / height : null,
        fading: status ? getComputedStyle(status).opacity !== "1" : false,
        content: document.body.innerText.includes(text),
      });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, content);

for (const delay of [0, 300, 900]) {
  test(`ikon selalu terisi penuh sebelum isi halaman tampil, jawaban ditahan ${delay}ms`, async ({ page }, info) => {
    await readySheet(page, emailFor(info, `penuh${delay}`));
    await page.waitForLoadState("networkidle");
    await page.route(
      (url) => url.pathname === "/app/lainnya",
      async (route) => {
        if (!route.request().headers()["next-router-prefetch"]) await new Promise((resolve) => setTimeout(resolve, delay));
        await route.continue();
      },
    );
    await record(page, "Buka Google Sheet");
    await page.getByRole("link", { name: "Lainnya" }).click();
    await expect(page.getByRole("link", { name: "Akun Google" })).toBeVisible();
    await page.waitForTimeout(400);

    const frames = await page.evaluate(() => (window as unknown as { frames: Frame[] }).frames);
    const shown = frames.filter(({ fill }) => fill !== null);
    expect(shown.length).toBeGreaterThan(5);
    expect(shown[0]!.fill).toBeLessThan(0.2);
    expect(shown.at(-1)!.fill).toBeGreaterThan(0.99);
    expect(shown.filter(({ fading }) => fading).every(({ fill }) => fill! > 0.99)).toBe(true);
    expect(frames.some(({ fill, content }) => fill !== null && content)).toBe(false);
    // Tidak ada frame kosong di antara ikon dan isi halaman.
    const last = frames.findLastIndex(({ fill }) => fill !== null);
    expect(frames[last + 1]!.content).toBe(true);
    console.log(info.project.name, delay, `ikon tampil ${Math.round(shown.at(-1)!.time - shown[0]!.time)}ms`);
  });
}
