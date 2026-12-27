import { FORM_OWNER_HEADER } from "@/domain/ledger-reply";

/** Null berarti sesinya sudah habis atau milik akun lain. Pemanggil tidak perlu menampilkan apa pun, karena halamannya dimuat ulang. */
export async function postAs<T>(userId: string, url: string, body: object = {}, signal: AbortSignal = AbortSignal.timeout(60_000)): Promise<T | null> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", [FORM_OWNER_HEADER]: userId },
    body: JSON.stringify(body),
    signal,
  });
  const reply = response.status === 401 ? null : ((await response.json()) as T & { error?: string });
  if (reply && reply.error !== "other-user") return reply;
  // Dimuat penuh, supaya tidak ada sisa data akun lama di memori.
  window.location.replace("/app");
  return null;
}
