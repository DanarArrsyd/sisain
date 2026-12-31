import "server-only";
import { randomUUID } from "node:crypto";
import { todayIn } from "@/domain/date";
import type { Ledger } from "@/domain/ledger";
import type { SaveReply } from "@/domain/ledger-reply";
import { getProfile, type SessionUser } from "@/server/auth/session";
import { GoogleApiError, callGoogle } from "@/server/google/api";
import { getAccessToken, getConnection, lockSheet } from "@/server/google/connection";
import { currentEndpoints } from "@/server/google/endpoints";
import { getFileState } from "./file";
import { fixRequests, parseLedger, type LedgerTables } from "./parse-ledger";
import { readTables } from "./read-ledger";

export type Current = { tables: LedgerTables; ledger: Ledger; today: string };
/** Unchanged berarti isinya sudah ada dari kiriman sebelumnya. */
export type Decision<Field extends string> =
  | { invalid: Field; problem: string }
  | { error: "conflict" }
  | "unchanged"
  | { requests: object[]; ledger: Ledger; isWritten: (after: Current) => boolean };

/** Google sudah menjawab bahwa permintaannya ditolak. Selain ini, bisa saja barisnya sudah tertulis. */
const isRefused = (error: unknown) => error instanceof GoogleApiError && error.status < 500;

/** Satu-satunya jalan untuk menambah isi Sheet: dikunci, dibaca ulang, diputuskan dari isi terbaru, lalu ditulis dalam satu batch. */
export async function changeLedger<Field extends string>(user: SessionUser, decide: (current: Current) => Decision<Field>): Promise<SaveReply<Field>> {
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
      return "missing" in tables ? null : { tables, today, ...parseLedger(tables, today, randomUUID) };
    };
    // Tab yang hilang membuat pembacaan gagal, jadi keadaan file diperiksa lebih dulu.
    if ((await getFileState(token, lock.connection)).state !== "available") return { error: "not-ready" };
    const current = await read();
    if (!current) return { error: "not-ready" };

    const done = (ledger: Ledger): SaveReply<Field> => ({ state: "ready", spreadsheetId, ledger, readAt: new Date().toISOString(), timeZone });
    const decision = decide(current);
    if (decision === "unchanged") return done(current.ledger);
    if (!("requests" in decision)) return decision;

    // Baris yang belum punya ID ikut diperbaiki, supaya ID di jawaban sama dengan yang ada di Sheet.
    const requests = [...fixRequests(current.tables.transactions, current.fixes), ...decision.requests];
    try {
      await callGoogle(`${currentEndpoints().sheets}/spreadsheets/${spreadsheetId}:batchUpdate`, token, { requests });
    } catch (error) {
      if (isRefused(error)) throw error;
      const after = await read();
      if (!after || !decision.isWritten(after)) throw error;
      return done(after.ledger);
    }
    return done(decision.ledger);
  } finally {
    await lock.release();
  }
}
