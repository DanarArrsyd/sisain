import { actionRoute, saveReply } from "@/server/action-route";
import { deleteEntry } from "@/server/sheet/edit-entry";

export const POST = actionRoute("Menghapus catatan", async (user, request) => saveReply(user, await deleteEntry(user, await request.json().catch(() => null))));
