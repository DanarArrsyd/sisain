import { actionRoute, reply } from "@/server/action-route";
import { disconnect } from "@/server/google/connection";

export const POST = actionRoute("Memutuskan Google Drive", async (user) => {
  await disconnect(user);
  return reply({ disconnected: true });
});
