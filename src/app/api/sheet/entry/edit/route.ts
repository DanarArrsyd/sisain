import { actionRoute, saveReply } from "@/server/action-route";
import { editEntry } from "@/server/sheet/edit-entry";

export const POST = actionRoute("Mengubah catatan", async (user, request) => saveReply(user, await editEntry(user, await request.json().catch(() => null))));
