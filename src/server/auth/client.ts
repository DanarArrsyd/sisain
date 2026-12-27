import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "@/server/env";
import { sessionCookieOptions } from "./cookies";

/** Client Supabase milik pengguna yang sedang login. RLS tetap berlaku. */
export async function createSessionClient() {
  const { url, key } = supabaseEnv();
  const store = await cookies();

  return createServerClient(url, key, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        try {
          for (const { name, value, options } of items) store.set(name, value, options);
        } catch {
          // Server Component tidak boleh menulis cookie. Sesi sudah diperbarui di src/proxy.ts.
        }
      },
    },
  });
}
