import type { CookieOptions } from "@supabase/ssr";

// Token sesi tidak pernah dibaca dari browser, jadi cookie dikunci HttpOnly.
// Secure hanya di Vercel, karena Safari menolak cookie Secure di http://localhost.
export const sessionCookieOptions: CookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.VERCEL === "1",
};
