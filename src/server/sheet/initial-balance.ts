import "server-only";
import { todayIn } from "@/domain/date";
import { checkInitialBalance, type InitialBalanceField } from "@/domain/initial-balance";
import { getProfile, type SessionUser } from "@/server/auth/session";
import { callGoogle } from "@/server/google/api";
import { getAccessToken, getConnection, lockSheet } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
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

/** Dibaca dari Sheet, karena daftar akun hanya disimpan di sana. */
export async function hasAccounts(user: SessionUser): Promise<boolean> {
  const connection = await getConnection(user);
  if (connection?.step !== "done" || !connection.spreadsheetId) return false;
  const [accounts] = await readTabs(await getAccessToken(user), connection.spreadsheetId, [tabs.accounts.title]);
  return accounts!.rows.length > 0;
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
