import type { BrowserContext, Page } from "@playwright/test";

const setFake = (context: BrowserContext, name: string, value: string) =>
  context.addCookies([{ name, value: encodeURIComponent(value), domain: "127.0.0.1", path: "/" }]);

export const loginAs = (context: BrowserContext, email: string) => setFake(context, "login", email);
export const googleReplies = (context: BrowserContext, mode: string) => setFake(context, "drive", mode);

export const loginButton = (page: Page) => page.getByRole("button", { name: "Lanjutkan dengan Google" });
export const connectButton = (page: Page) => page.getByRole("button", { name: "Hubungkan Google Drive" });
