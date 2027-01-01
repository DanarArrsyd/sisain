import { actionRoute, saveReply } from "@/server/action-route";
import { saveBill } from "@/server/sheet/save-bill";

export const POST = actionRoute("Menyimpan tagihan", async (user, request) => saveReply(user, await saveBill(user, await request.json().catch(() => null))));
