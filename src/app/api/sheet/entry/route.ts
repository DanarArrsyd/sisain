import { actionRoute, saveReply } from "@/server/action-route";
import { saveEntry } from "@/server/sheet/save-entry";

export const POST = actionRoute("Menyimpan catatan", async (user, request) => saveReply(user, await saveEntry(user, await request.json().catch(() => null))));
