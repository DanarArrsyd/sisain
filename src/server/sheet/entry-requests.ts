import { isSalary } from "../../domain/period.ts";
import { toSheetDate, toSheetTime } from "../../domain/date.ts";
import type { Category, Transaction } from "../../domain/ledger.ts";
import type { LedgerTables } from "./parse-ledger.ts";
import { directions, kinds, tabs } from "./schema.ts";
import { toRow, type Cell } from "./table.ts";

const nameOf = <T>(names: Record<string, T>, value: T) => Object.keys(names).find((name) => names[name] === value)!;

export function transactionCells({ id, date, time, kind, amount, from, to, category, method, link, group, startsPeriod, note }: Transaction): Record<string, Cell> {
  const cells: Record<string, Cell | null> = {
    id,
    tanggal: toSheetDate(date),
    jenis: nameOf(kinds, kind),
    nominal: amount,
    akun_asal: from,
    akun_tujuan: to,
    kategori: category,
    metode: method,
    jam: time === null ? null : toSheetTime(time),
    kaitan: link,
    grup: group,
    // Gaji susulan ditulis FALSE, karena yang kosong berarti memulai periode.
    mulai_periode: isSalary({ kind, category }) ? startsPeriod : null,
    catatan: note,
  };
  return Object.fromEntries(Object.entries(cells).filter((entry): entry is [string, Cell] => entry[1] !== null));
}

/** Semua baris satu kejadian ditulis dalam satu batch, jadi berhasil atau gagal bersama. */
export function entryRequests(tables: LedgerTables, transactions: readonly Transaction[], newCategory: Category | null): object[] {
  const append = (sheetId: number, rows: object[]) => ({ appendCells: { sheetId, rows, fields: "userEnteredValue" } });
  return [
    ...(newCategory ? [append(tabs.categories.sheetId, [toRow(tables.categories.columns, { nama: newCategory.name, arah: nameOf(directions, newCategory.direction) })])] : []),
    ...(transactions.length ? [append(tabs.transactions.sheetId, transactions.map((entry) => toRow(tables.transactions.columns, transactionCells(entry))))] : []),
  ];
}
