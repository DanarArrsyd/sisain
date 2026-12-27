import { actionRoute, reply } from "@/server/action-route";
import { saveEntry } from "@/server/sheet/save-entry";

export const POST = actionRoute("Menyimpan catatan", async (user, request) => {
  const result = await saveEntry(user, await request.json().catch(() => null));
  const status = "invalid" in result ? 422 : "error" in result ? 409 : 200;
  return reply({ ...result, userId: user.id }, status);
});
