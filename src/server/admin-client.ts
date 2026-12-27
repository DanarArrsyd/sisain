import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv, supabaseSecretKey } from "@/server/env";

/** Melewati RLS. Setiap query wajib disaring dengan ID dari sesi. */
export function createAdminClient() {
  return createClient(supabaseEnv().url, supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
