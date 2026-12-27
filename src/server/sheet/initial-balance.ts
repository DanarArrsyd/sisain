import "server-only";
import { todayIn } from "@/domain/date";
import { checkInitialBalance, type InitialBalanceField } from "@/domain/initial-balance";
import { getProfile, type SessionUser } from "@/server/auth/session";
import { callGoogle } from "@/server/google/api";
import { getAccessToken, getConnection, lockSheet, type Connection } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { getFileState } from "./file";
import { initialBalanceRequests } from "./initial-balance-requests";
import { tabs } from "./schema";
import { readTable, type Table } from "./table";

async function readTabs(token: string, spreadsheetId: string, titles: readonly string[]): Promise<Table[]> {
  const query = new URLSearchParams({ valueRenderOption: "UNFORMATTED_VALUE", majorDimension: "ROWS" });
  for (const title of titles) query.append("ranges", `'${title}'!A1:Z`);
  const { valueRanges } = await callGoogle<{ valueRanges: { values?: (string | number | boolean)[][] }[] }>(
    `${currentEndpoints().sheets}/spreadsheets/${spreadsheetId}/values:batchGet?${query}`,
    token,
  );
  return valueRanges.map(({ values }) => readTable(values));
}

export type SheetStatus = { state: "trashed" | "missing" | "empty" | "ready"; name?: string };

/** Drive ditanya lebih dulu, karena Sheets API masih membuka file di Sampah dan file yang baru dihapus permanen. */
export async function getSheetStatus(user: SessionUser, connection: Connection): Promise<SheetStatus> {
  const token = await getAccessToken(user);
  const { state, name } = await getFileState(token, connection);
  if (state !== "available") return { state, name };
  const [accounts] = await readTabs(token, connection.spreadsheetId!, [tabs.accounts.title]);
  return { state: accounts!.rows.length > 0 ? "ready" : "empty", name };
}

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
