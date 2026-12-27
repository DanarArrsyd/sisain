import { actionRoute, reply } from "@/server/action-route";
import { saveInitialBalance } from "@/server/sheet/initial-balance";

export const POST = actionRoute("Menyimpan saldo awal", async (user, request) => {
  const result = await saveInitialBalance(user, await request.json().catch(() => null));
  if (result === "saved") return reply({ saved: true });
  if (typeof result === "object") return reply(result, 422);
  return reply({ error: result }, 409);
});
