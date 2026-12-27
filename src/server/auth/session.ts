import "server-only";
import type { TimeZone } from "@/domain/time-zone";
import { createAdminClient } from "@/server/admin-client";
import { createSessionClient } from "./client";

export type SessionUser = { id: string; email: string };

/** Satu-satunya sumber identitas pengguna. Jangan menerima ID pengguna dari client. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub || !claims.email) return null;
  return { id: claims.sub, email: claims.email };
}

/** ID akun Google yang dipakai login. Email tidak dipakai, karena bisa berubah. */
export async function getLoginGoogleSub(): Promise<string | null> {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  const identity = data.user?.identities?.find(({ provider }) => provider === "google");
  const sub: unknown = identity?.identity_data?.sub;
  return typeof sub === "string" ? sub : null;
}

/** Pengguna tidak punya hak tulis ke profiles, jadi perubahannya lewat server dengan ID dari sesi. */
export async function saveTimeZone(user: SessionUser, timeZone: TimeZone): Promise<void> {
  const { error } = await createAdminClient().from("profiles").update({ time_zone: timeZone }).eq("id", user.id);
  if (error) throw new Error(`Zona waktu tidak bisa disimpan: ${error.code}`);
}

export async function getProfile(user: SessionUser): Promise<{ name: string; timeZone: TimeZone }> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("profiles").select("name, time_zone").eq("id", user.id).single();
  if (error) throw new Error(`Profil tidak bisa dibaca: ${error.code}`);
  return { name: data.name, timeZone: data.time_zone };
}
