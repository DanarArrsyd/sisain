import { actionRoute, saveReply } from "@/server/action-route";
import { editBill } from "@/server/sheet/save-bill";

export const POST = actionRoute("Mengubah tagihan", async (user, request) => saveReply(user, await editBill(user, await request.json().catch(() => null))));
