import { defineConfig, devices } from "@playwright/test";

const env = {
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54999",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-key",
};

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { baseURL: "http://localhost:3100", locale: "id-ID" },
  projects: [
    { name: "iphone-13", use: { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } } },
    { name: "lebar-360", use: { ...devices["iPhone 13"], viewport: { width: 360, height: 640 } } },
  ],
  webServer: [
    { command: "node e2e/fake-supabase.ts", url: "http://127.0.0.1:54999/health" },
    { command: "npm run build && npm run start -- -p 3100", url: "http://localhost:3100/app", env, timeout: 120_000 },
  ],
});
