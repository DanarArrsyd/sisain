import "server-only";
import { randomUUID } from "node:crypto";
import { todayIn } from "@/domain/date";
import type { SaveReply } from "@/domain/ledger-reply";
import { checkEntry, feeId, sameTransactions } from "@/domain/new-entry";
import type { Transaction } from "@/domain/ledger";
import { getProfile, type SessionUser } from "@/server/auth/session";
import { GoogleApiError, callGoogle } from "@/server/google/api";
import { getAccessToken, getConnection, lockSheet } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { entryRequests } from "./entry-requests";
import { getFileState } from "./file";
import { fixRequests, parseLedger } from "./parse-ledger";
import { readTables } from "./read-ledger";

/** Google sudah menjawab bahwa permintaannya ditolak. Selain ini, bisa saja barisnya sudah tertulis. */
const isRefused = (error: unknown) => error instanceof GoogleApiError && error.status < 500;

export async function saveEntry(user: SessionUser, input: unknown): Promise<SaveReply> {
  const { timeZone } = await getProfile(user);
  const today = todayIn(timeZone, new Date());

  const lock = await lockSheet(user);
  if (!lock) return { error: (await getConnection(user)) ? "busy" : "not-ready" };
  try {
    const { step, spreadsheetId } = lock.connection;
    if (step !== "done" || !spreadsheetId) return { error: "not-ready" };
    const token = await getAccessToken(user);

    const read = async () => {
      const tables = await readTables(token, spreadsheetId);
      return "missing" in tables ? null : { tables, ...parseLedger(tables, today, randomUUID) };
    };
    // Tab yang hilang membuat pembacaan gagal, jadi keadaan file diperiksa lebih dulu.
    if ((await getFileState(token, lock.connection)).state !== "available") return { error: "not-ready" };
    const current = await read();
    if (!current) return { error: "not-ready" };
    const { tables, ledger, fixes } = current;

    const checked = checkEntry(input, { today, accounts: ledger.accounts, categories: ledger.categories });
    if (!checked.ok) return { invalid: checked.field, problem: checked.problem };
    const { transactions, newCategory } = checked;
    const done = (latest: typeof ledger): SaveReply => ({ state: "ready", spreadsheetId, ledger: latest, readAt: new Date().toISOString(), timeZone });

    const existing = findRows(current, transactions[0]!.id!);
    if (existing.found) return sameTransactions(existing.transactions, transactions) ? done(ledger) : { error: "conflict" };

    // Baris yang belum punya ID ikut diperbaiki, supaya ID di jawaban sama dengan yang ada di Sheet.
    const requests = [...fixRequests(tables.transactions, fixes), ...entryRequests(tables, transactions, newCategory)];
    try {
      await callGoogle(`${currentEndpoints().sheets}/spreadsheets/${spreadsheetId}:batchUpdate`, token, { requests });
    } catch (error) {
      if (isRefused(error)) throw error;
      const after = await read();
      if (!after || !sameTransactions(findRows(after, transactions[0]!.id!).transactions, transactions)) throw error;
      return done(after.ledger);
    }
    return done({
      ...ledger,
      transactions: [...ledger.transactions, ...transactions],
      categories: newCategory ? [...ledger.categories, newCategory] : ledger.categories,
    });
  } finally {
    await lock.release();
  }
}

/** Dicari di baris mentah juga, supaya baris yang sudah diubah menjadi salah di Sheet tidak ditulis dobel. */
function findRows({ tables, ledger }: { tables: { transactions: { rows: Record<string, unknown>[] } }; ledger: { transactions: Transaction[] } }, id: string) {
  const belongs = (value: unknown) => value === id || value === feeId(id);
  return {
    found: tables.transactions.rows.some((row) => belongs(row.id)),
    transactions: ledger.transactions.filter((entry) => belongs(entry.id)),
  };
}
