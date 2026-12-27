import { actionRoute, reply } from "@/server/action-route";
import { restoreFile, startOver } from "@/server/sheet/file";

/** Halaman dimuat ulang setelahnya, jadi "changed" cukup dianggap selesai: keadaan terbaru langsung tampil. */
export const POST = actionRoute("Pemulihan Sheet", async (user, request) => {
  const { action } = ((await request.json().catch(() => null)) ?? {}) as { action?: unknown };
  if (action !== "restore" && action !== "start-over") return reply({ error: "invalid" }, 422);
  const result = await (action === "restore" ? restoreFile(user) : startOver(user));
  return result === "busy" ? reply({ error: "busy" }, 409) : reply({ result });
});
