import { expect, type APIRequestContext, type BrowserContext, type Page, type TestInfo } from "@playwright/test";

const setFake = (context: BrowserContext, name: string, value: string) =>
  context.addCookies([{ name, value: encodeURIComponent(value), domain: "127.0.0.1", path: "/" }]);

export const loginAs = (context: BrowserContext, email: string) => setFake(context, "login", email);
export const googleReplies = (context: BrowserContext, mode: string) => setFake(context, "drive", mode);

export const loginButton = (page: Page) => page.getByRole("button", { name: "Lanjutkan dengan Google" });
export const connectButton = (page: Page) => page.getByRole("button", { name: "Hubungkan Google Drive" });

/** Unik di setiap putaran, supaya sisa data dari test sebelumnya tidak ikut terbaca. */
export const emailFor = (info: TestInfo, name: string) =>
  `${name}-${info.project.name}-${info.repeatEachIndex}-${info.retry}@example.test`;

export async function login(page: Page, email: string) {
  await loginAs(page.context(), email);
  await page.goto("/app");
  await loginButton(page).click();
  await expect(connectButton(page)).toBeVisible();
}

export const expectHome = async (page: Page) => {
  await expect(page.getByRole("heading", { name: "Uang yang ada" })).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL("/app");
};

export async function readySheet(page: Page, email: string, bank = "3000000") {
  await login(page, email);
  await connectButton(page).click();
  await page.getByRole("link", { name: "Isi saldo awal" }).click({ timeout: 15_000 });
  await page.getByLabel("M-Banking").fill(bank);
  await page.getByRole("button", { name: "Simpan dan mulai" }).click();
  await expect(page.getByRole("list").first().getByText("M-Banking")).toBeVisible({ timeout: 15_000 });
}

/** Mengirim seperti layar milik akun yang sedang masuk. Penolakan tanpa pemilik menyebut ID pengguna sesi. */
export async function send(request: APIRequestContext, path: string, data: unknown = {}) {
  const headers = { origin: "http://localhost:3100" };
  const { userId } = await (await request.post("/api/sheet/ledger", { headers })).json();
  return request.post(path, { headers: { ...headers, "x-sisain-form-owner": userId }, data });
}

export async function finishSetup(page: Page) {
  await expect(page.getByRole("heading", { name: "Sheet sudah jadi" })).toBeVisible({ timeout: 15_000 });
  await page.goto("/app/akun");
  await expect(page.getByText("Tersambung", { exact: true })).toBeVisible();
}
