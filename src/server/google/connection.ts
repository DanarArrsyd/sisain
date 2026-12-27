import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { SessionUser } from "@/server/auth/session";
import { supabaseEnv, supabaseSecretKey, tokenEncryptionKey } from "@/server/env";
import { encryptToken } from "./token-crypto";

const KEY_VERSION = 1;

/** Melewati RLS. Setiap query wajib disaring dengan ID dari sesi. */
function createAdminClient() {
  return createClient(supabaseEnv().url, supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function isDriveConnected(user: SessionUser): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("google_connections")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(`Koneksi Google tidak bisa dibaca: ${error.code}`);
  return data?.status === "connected";
}

/** ID folder dan spreadsheet sengaja tidak ditulis, supaya tetap ada saat menghubungkan ulang. */
export async function saveConnection(user: SessionUser, googleSub: string, refreshToken: string): Promise<void> {
  const { error } = await createAdminClient()
    .from("google_connections")
    .upsert({
      user_id: user.id,
      google_sub: googleSub,
      refresh_token_encrypted: encryptToken(refreshToken, tokenEncryptionKey(), user.id),
      key_version: KEY_VERSION,
      status: "connected",
      updated_at: new Date().toISOString(),
    });
  if (error) throw new Error(`Koneksi Google tidak bisa disimpan: ${error.code}`);
}
