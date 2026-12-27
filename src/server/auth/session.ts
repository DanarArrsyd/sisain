import "server-only";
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

export async function getProfileName(user: SessionUser): Promise<string> {
  const supabase = await createSessionClient();
  const { data, error } = await supabase.from("profiles").select("name").eq("id", user.id).maybeSingle();
  if (error) throw new Error(`Profil tidak bisa dibaca: ${error.code}`);
  return data?.name ?? "";
}
