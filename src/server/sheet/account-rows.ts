import { toSheetDate } from "../../domain/date.ts";
import type { NewAccount } from "../../domain/new-account.ts";
import { accountTypes, tabs } from "./schema.ts";
import { toRow, type Cell, type Table } from "./table.ts";

type Row = { nama: string; tipe: string; amount: number; counted?: boolean };

const cellsOf = ({ nama, tipe, amount, counted = true }: Row, today: string) => ({ nama, tipe, saldo_awal: amount, tanggal_saldo_awal: toSheetDate(today), ikut_dihitung: counted }) satisfies Record<string, Cell>;

/** Akun baru selalu ditambahkan di bawah. Baris yang sudah ada tidak pernah diubah. */
export const accountsRequest = (accounts: Table, rows: readonly Row[], today: string) => ({
  appendCells: { sheetId: tabs.accounts.sheetId, rows: rows.map((row) => toRow(accounts.columns, cellsOf(row, today))), fields: "userEnteredValue" },
});

/** Dari baris mentah, supaya nama di baris yang bermasalah juga tidak dipakai ulang. */
export const takenNames = (accounts: Table): string[] => accounts.rows.flatMap(({ nama }) => (nama === undefined ? [] : [String(nama).trim()]));

export const toAccountRow = ({ name, type, balance, counted }: NewAccount): Row => ({ nama: name, tipe: Object.keys(accountTypes).find((key) => accountTypes[key] === type)!, amount: balance, counted });

/** Kiriman ulang dikenali dari isinya, karena tab Akun tidak punya kolom ID. */
export function hasAccount(accounts: Table, account: NewAccount, today: string): boolean {
  const wanted = cellsOf(toAccountRow(account), today);
  return accounts.rows.some((row) => Object.entries(wanted).every(([column, value]) => row[column] === value));
}

/** Isi tab setelah baris baru ditulis, untuk menghitung ulang tanpa membaca Sheet sekali lagi. */
export const withAccount = (accounts: Table, account: NewAccount, today: string): Table => ({
  ...accounts,
  rows: [...accounts.rows, { ...cellsOf(toAccountRow(account), today), rowIndex: Math.max(0, ...accounts.rows.map(({ rowIndex }) => rowIndex)) + 1 }],
});
