import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const loginAs = (context: BrowserContext, email: string) =>
  context.addCookies([{ name: "login", value: encodeURIComponent(email), domain: "127.0.0.1", path: "/" }]);

const loginButton = (page: Page) => page.getByRole("button", { name: "Lanjutkan dengan Google" });

test("masuk, tetap masuk setelah dimuat ulang, lalu keluar", async ({ page, context }) => {
  await loginAs(context, "a@example.test");
  await page.goto("/app");
  await loginButton(page).click();
  await expect(page.getByRole("heading", { name: "a@example.test" })).toBeVisible();
  await expect(page).toHaveURL("/app");

  await page.reload();
  await expect(page.getByRole("heading", { name: "a@example.test" })).toBeVisible();

  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(loginButton(page)).toBeVisible();
  await page.goto("/app");
  await expect(loginButton(page)).toBeVisible();
});

test("dua akun hanya melihat akunnya sendiri", async ({ browser }) => {
  const [a, b] = await Promise.all([browser.newContext(), browser.newContext()]);
  await loginAs(a, "a@example.test");
  await loginAs(b, "b@example.test");
  const [pageA, pageB] = await Promise.all([a.newPage(), b.newPage()]);
  for (const page of [pageA, pageB]) {
    await page.goto("/app");
    await loginButton(page).click();
    await expect(page.getByRole("heading", { name: "@example.test" })).toBeVisible();
  }
  await pageA.reload();
  await expect(pageA.getByText("a@example.test")).toBeVisible();
  await expect(pageA.getByText("b@example.test")).toHaveCount(0);
  await expect(pageB.getByText("a@example.test")).toHaveCount(0);

  const response = await a.request.get("/app");
  expect(response.headers()["cache-control"]).toContain("no-store");
  for (const cookie of (await a.cookies()).filter(({ name }) => name.startsWith("sb-"))) {
    expect(cookie.httpOnly, cookie.name).toBe(true);
  }
  await Promise.all([a.close(), b.close()]);
});

test("login yang dibatalkan dan gagal menampilkan pesan", async ({ page, context }) => {
  await loginAs(context, "batal");
  await page.goto("/app");
  await loginButton(page).click();
  await expect(page.getByText("Login dibatalkan.")).toBeVisible();

  await page.goto("/auth/callback?code=palsu");
  await expect(page.getByText("Login belum berhasil.")).toBeVisible();
  await expect(loginButton(page)).toBeVisible();
});

test("sesi palsu ditolak dan POST dari situs lain ditolak", async ({ page, context, request }) => {
  const forged = Buffer.from(JSON.stringify({ access_token: "a.b.c", refresh_token: "x", expires_at: 9999999999, user: { id: "x", email: "b@example.test" } }));
  await context.addCookies([{ name: "sb-127-auth-token", value: `base64-${forged.toString("base64url")}`, domain: "localhost", path: "/" }]);
  await page.goto("/app");
  await expect(loginButton(page)).toBeVisible();

  for (const path of ["/auth/google", "/auth/logout"]) {
    const response = await request.post(path, { headers: { origin: "https://jahat.test" }, maxRedirects: 0 });
    expect(response.status(), path).toBe(403);
  }
});

test("layar tidak melebar dan tombol bisa dijangkau keyboard", async ({ page }, info) => {
  for (const path of ["/app", "/app?masuk=gagal"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.screenshot({ path: info.outputPath(path.includes("gagal") ? "gagal.png" : "masuk.png"), fullPage: true });
  }
  await loginButton(page).focus();
  await expect(loginButton(page)).toBeFocused();
});

test("manifest membuka /app dan semua ikonnya ada", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ id: "/app", start_url: "/app", display: "standalone" });
  for (const { src } of manifest.icons) expect((await request.get(src)).status(), src).toBe(200);
});
