import { actionRoute, reply } from "@/server/action-route";
import { readLedger } from "@/server/sheet/read-ledger";

/** POST, karena membaca Sheet juga mengisi ID dan menandai baris yang salah. */
export const POST = actionRoute("Membaca Sheet", async (user) => reply({ ...(await readLedger(user)), userId: user.id }));
