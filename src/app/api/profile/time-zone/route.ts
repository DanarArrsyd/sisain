import { isTimeZone } from "@/domain/time-zone";
import { actionRoute, reply } from "@/server/action-route";
import { saveTimeZone } from "@/server/auth/session";

export const POST = actionRoute("Menyimpan zona waktu", async (user, request) => {
  const { timeZone } = ((await request.json().catch(() => null)) ?? {}) as { timeZone?: unknown };
  if (!isTimeZone(timeZone)) return reply({ error: "invalid" }, 422);
  await saveTimeZone(user, timeZone);
  return reply({ timeZone });
});
