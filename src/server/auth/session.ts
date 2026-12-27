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
