import { FORM_OWNER_HEADER } from "@/domain/ledger-reply";
import { actionRoute, reply } from "@/server/action-route";
import { saveEntry } from "@/server/sheet/save-entry";

export const POST = actionRoute("Menyimpan catatan", async (user, request) => {
  // Hanya syarat, bukan izin. Akses tetap dari sesi. Tanpa ini, form di tab lama bisa menulis ke Sheet akun yang baru masuk.
  if (request.headers.get(FORM_OWNER_HEADER) !== user.id) return reply({ error: "other-user", userId: user.id }, 409);
  const result = await saveEntry(user, await request.json().catch(() => null));
  const status = "invalid" in result ? 422 : "error" in result ? 409 : 200;
  return reply({ ...result, userId: user.id }, status);
});
