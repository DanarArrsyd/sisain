import { actionRoute, saveReply } from "@/server/action-route";
import { saveAccount } from "@/server/sheet/save-account";

export const POST = actionRoute("Menambah akun", async (user, request) => saveReply(user, await saveAccount(user, await request.json().catch(() => null))));
