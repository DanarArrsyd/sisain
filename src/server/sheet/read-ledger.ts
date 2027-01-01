import "server-only";
import { randomUUID } from "node:crypto";
import { todayIn } from "@/domain/date";
import type { LedgerReply } from "@/domain/ledger-reply";
import { getProfile, type SessionUser } from "@/server/auth/session";
import { GoogleApiError, callGoogle } from "@/server/google/api";
import { getAccessToken, getConnection, lockSheet } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { getFileState } from "./file";
import { fixRequests, missingColumns, parseLedger, type LedgerTables } from "./parse-ledger";
import { readTabs } from "./read-tabs";
import { tabs } from "./schema";

const needed = [tabs.transactions, tabs.accounts, tabs.categories, tabs.bills, tabs.meta] as const;
const url = (spreadsheetId: string) => `${currentEndpoints().sheets}/spreadsheets/${spreadsheetId}`;

export async function readTables(token: string, spreadsheetId: string): Promise<LedgerTables | { missing: string[] }> {
  try {
    const tables = await readTabs(token, spreadsheetId, needed.map(({ title }) => title));
    const missing = needed.flatMap((tab, index) => missingColumns(tab, tables[index]!).map((name) => `kolom ${name} di tab ${tab.title}`));
    return missing.length ? { missing } : { transactions: tables[0]!, accounts: tables[1]!, categories: tables[2]!, bills: tables[3]!, meta: tables[4]! };
  } catch (error) {
    // Google menolak seluruh pembacaan kalau satu tab tidak ada, tanpa menyebut tab mana.
    if (!(error instanceof GoogleApiError) || error.status !== 400) throw error;
    const { sheets } = await callGoogle<{ sheets: { properties: { title: string } }[] }>(`${url(spreadsheetId)}?fields=sheets.properties.title`, token);
    const titles = sheets.map(({ properties }) => properties.title);
    const missing = needed.filter(({ title }) => !titles.includes(title)).map(({ title }) => `tab ${title}`);
    if (!missing.length) throw error;
    return { missing };
  }
}

/** Dibaca ulang di dalam kunci, supaya nomor baris yang ditulis berasal dari pembacaan yang baru saja terjadi. */
async function applyFixes(user: SessionUser, token: string, spreadsheetId: string, today: string): Promise<void> {
  const lock = await lockSheet(user);
  // Penulisan lain sedang berjalan. ID dan tandanya diisi pada pembacaan berikutnya.
  if (!lock) return;
  try {
    const tables = await readTables(token, spreadsheetId);
    if ("missing" in tables) return;
    const requests = fixRequests(tables, parseLedger(tables, today, randomUUID).fixes);
    if (requests.length) await callGoogle(`${url(spreadsheetId)}:batchUpdate`, token, { requests });
  } finally {
    await lock.release();
  }
}

export async function readLedger(user: SessionUser): Promise<LedgerReply> {
  const connection = await getConnection(user);
  if (connection?.step !== "done" || !connection.spreadsheetId) return { state: "not-ready" };
  const { spreadsheetId } = connection;
  const [token, { timeZone }] = await Promise.all([getAccessToken(user), getProfile(user)]);
  const today = todayIn(timeZone, new Date());

  // Drive ikut ditanya, karena Sheets API masih membuka file di Sampah dan file yang baru dihapus permanen.
  const reading = readTables(token, spreadsheetId);
  reading.catch(() => {});
  const { state, name } = await getFileState(token, connection);
  if (state !== "available") return { state, fileName: name ?? null };

  let tables = await reading;
  if ("missing" in tables) return { state: "broken", spreadsheetId, missing: tables.missing };
  let parsed = parseLedger(tables, today, randomUUID);
  if (parsed.fixes.length) {
    await applyFixes(user, token, spreadsheetId, today);
    // Dibaca kembali supaya ID yang dipakai app adalah yang benar-benar ada di Sheet.
    tables = await readTables(token, spreadsheetId);
    if ("missing" in tables) return { state: "broken", spreadsheetId, missing: tables.missing };
    parsed = parseLedger(tables, today, randomUUID);
    const unwritten = new Set(parsed.fixes.flatMap(({ id }) => id ?? []));
    parsed.ledger.transactions = parsed.ledger.transactions.map((entry) => (entry.id && unwritten.has(entry.id) ? { ...entry, id: null } : entry));
  }
  if (!parsed.ledger.accounts.length && !parsed.ledger.issues.length) return { state: "empty" };
  return { state: "ready", spreadsheetId, ledger: parsed.ledger, readAt: new Date().toISOString(), timeZone };
}
