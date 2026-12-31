import { actionRoute, saveReply } from "@/server/action-route";
import { savePayday } from "@/server/sheet/save-payday";

export const POST = actionRoute("Menyimpan perkiraan gajian", async (user, request) => saveReply(user, await savePayday(user, await request.json().catch(() => null))));
