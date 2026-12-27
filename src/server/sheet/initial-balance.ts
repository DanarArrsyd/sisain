import "server-only";
import { todayIn } from "@/domain/date";
import { checkInitialBalance, type InitialBalanceField } from "@/domain/initial-balance";
import { getProfile, type SessionUser } from "@/server/auth/session";
import { callGoogle } from "@/server/google/api";
import { getAccessToken, getConnection, lockSheet } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { getFileState } from "./file";
import { initialBalanceRequests } from "./initial-balance-requests";
import { tabs } from "./schema";
import { readTabs } from "./read-tabs";

export type SaveResult = "saved" | "busy" | "not-ready" | "conflict" | { invalid: InitialBalanceField };

export async function saveInitialBalance(user: SessionUser, input: unknown): Promise<SaveResult> {
  const today = todayIn((await getProfile(user)).timeZone, new Date());
  const checked = checkInitialBalance(input, today);
  if (!checked.ok) return { invalid: checked.field };

  const lock = await lockSheet(user);
  if (!lock) return (await getConnection(user)) ? "busy" : "not-ready";
  try {
    const { step, spreadsheetId } = lock.connection;
    if (step !== "done" || !spreadsheetId) return "not-ready";

    const token = await getAccessToken(user);
    if ((await getFileState(token, lock.connection)).state !== "available") return "not-ready";
    const [accounts, meta] = await readTabs(token, spreadsheetId, [tabs.accounts.title, tabs.meta.title]);
    const requests = initialBalanceRequests(accounts!, meta!, checked.value, today);
    if (!requests) return "conflict";
    if (requests.length) {
      await callGoogle(`${currentEndpoints().sheets}/spreadsheets/${spreadsheetId}:batchUpdate`, token, { requests });
    }
    return "saved";
  } finally {
    await lock.release();
  }
}
