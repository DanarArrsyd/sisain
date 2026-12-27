import { actionRoute, reply } from "@/server/action-route";
import { getConnection } from "@/server/google/connection";
import { runNextSetupStep } from "@/server/sheet/setup";

export const POST = actionRoute("Langkah pembuatan Sheet", async (user) => {
  const next = await runNextSetupStep(user);
  if (next) return reply({ next });
  return reply({ error: (await getConnection(user)) ? "busy" : "disconnected" }, 409);
});
