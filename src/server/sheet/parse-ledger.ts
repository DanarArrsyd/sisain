import { checkTransaction, type RawTransaction, type Unreadable } from "../../domain/check-transaction.ts";
import { fromSheetDate, fromSheetTime } from "../../domain/date.ts";
import type { Account, Category, Ledger, RowIssue, Transaction } from "../../domain/ledger.ts";
import { isDate } from "../../domain/date.ts";
import { MAX_AMOUNT } from "../../domain/money.ts";
import { readPayday } from "./meta-rows.ts";
import { accountTypes, directions, kinds, tabs, type Tab } from "./schema.ts";
import type { Cell, SheetRow, Table } from "./table.ts";

export type RowFix = { rowIndex: number; id?: string; check?: string };
export type LedgerTables = { transactions: Table; accounts: Table; categories: Table; meta: Table };

const text = (cell: Cell | undefined): string | null => (cell === undefined || String(cell).trim() === "" ? null : String(cell).trim());
const unreadable = (cell: Cell): Unreadable => ({ unreadable: String(cell) });
const lookup = <T>(map: Record<string, T>, cell: Cell | undefined): T | null | Unreadable => {
  const value = text(cell);
  if (value === null) return null;
  return Object.hasOwn(map, value) ? map[value]! : unreadable(value);
};

function readDate(cell: Cell | undefined): string | null | Unreadable {
  if (text(cell) === null) return null;
  if (typeof cell === "number") return fromSheetDate(cell) ?? unreadable(cell);
  const value = text(cell)!;
  return isDate(value) ? value : unreadable(value);
}

function readTime(cell: Cell | undefined): string | null | Unreadable {
  if (text(cell) === null) return null;
  return (typeof cell === "number" ? fromSheetTime(cell) : null) ?? unreadable(cell!);
}

function readTransaction(row: SheetRow): RawTransaction {
  const amount = row.nominal;
  return {
    id: text(row.id),
    date: readDate(row.tanggal),
    time: readTime(row.jam),
    kind: lookup(kinds, row.jenis),
    amount: text(amount) === null ? null : typeof amount === "number" ? amount : unreadable(amount!),
    from: text(row.akun_asal),
    to: text(row.akun_tujuan),
    category: text(row.kategori),
    method: text(row.metode),
    link: text(row.kaitan),
    group: text(row.grup),
    startsPeriod: typeof row.mulai_periode === "boolean" ? row.mulai_periode : null,
    note: text(row.catatan),
  };
}

function readAccounts(table: Table) {
  const accounts: Account[] = [];
  const issues: RowIssue[] = [];
  for (const row of table.rows) {
    const name = text(row.nama);
    const type = lookup(accountTypes, row.tipe);
    const openingDate = readDate(row.tanggal_saldo_awal);
    const openingBalance = row.saldo_awal;
    const problem =
      name === null ? "Nama akun kosong"
      : accounts.some((account) => account.name === name) ? `Nama akun "${name}" dipakai dua kali`
      : typeof type !== "string" ? "Tipe akun kosong atau tidak dikenal"
      : typeof openingBalance !== "number" || !Number.isInteger(openingBalance) || Math.abs(openingBalance) > MAX_AMOUNT ? "Saldo awal harus angka bulat"
      : typeof openingDate !== "string" ? "Tanggal saldo awal kosong atau tidak terbaca"
      : null;
    if (problem) issues.push({ tab: tabs.accounts.title, row: row.rowIndex + 1, problem });
    else {
      accounts.push({
        name: name!,
        type: type as Account["type"],
        openingBalance: openingBalance as number,
        openingDate: openingDate as string,
        counted: row.ikut_dihitung !== false,
      });
    }
  }
  return { accounts, issues };
}

function readCategories(table: Table) {
  const categories: Category[] = [];
  const issues: RowIssue[] = [];
  for (const row of table.rows) {
    const name = text(row.nama);
    const direction = lookup(directions, row.arah);
    const problem = name === null ? "Nama kategori kosong" : typeof direction !== "string" ? "Arah harus masuk atau keluar" : null;
    if (problem) issues.push({ tab: tabs.categories.title, row: row.rowIndex + 1, problem });
    else categories.push({ name: name!, direction: direction as Category["direction"] });
  }
  return { categories, issues };
}

/** Baris yang isinya sudah dihapus pengguna, tetapi ID atau tandanya tertinggal, dianggap kosong. */
const hasContent = (row: SheetRow) =>
  Object.entries(row).some(([name, cell]) => !["id", "cek", "rowIndex"].includes(name) && text(cell) !== null);

/** Membaca tab-tab yang dibutuhkan menjadi catatan yang bisa dihitung, beserta sel yang perlu diperbaiki app dan letak setiap ID, termasuk baris yang salah. */
export function parseLedger(tables: LedgerTables, today: string, createId: () => string): { ledger: Ledger; fixes: RowFix[]; rowIndexes: Map<string, number> } {
  const { accounts, issues: accountIssues } = readAccounts(tables.accounts);
  const { categories, issues: categoryIssues } = readCategories(tables.categories);
  const transactions: Transaction[] = [];
  const transactionIssues: RowIssue[] = [];
  const fixes: RowFix[] = [];
  const rowIndexes = new Map<string, number>();

  for (const row of tables.transactions.rows) {
    const mark = text(row.cek) ?? "";
    if (!hasContent(row)) {
      if (mark) fixes.push({ rowIndex: row.rowIndex, check: "" });
      continue;
    }
    const raw = readTransaction(row);
    const fix: RowFix = { rowIndex: row.rowIndex };
    if (raw.id === null || rowIndexes.has(raw.id)) fix.id = raw.id = createId();
    rowIndexes.set(raw.id, row.rowIndex);

    const result = checkTransaction(raw, { today, accounts, categories });
    if (result.ok) transactions.push(result.transaction);
    else transactionIssues.push({ tab: tabs.transactions.title, row: row.rowIndex + 1, problem: result.problem });
    const check = result.ok ? "" : result.problem;
    if (check !== mark) fix.check = check;
    if (fix.id !== undefined || fix.check !== undefined) fixes.push(fix);
  }

  return {
    ledger: { accounts, categories, transactions, issues: [...accountIssues, ...categoryIssues, ...transactionIssues], nextPayday: readPayday(tables.meta) },
    fixes,
    rowIndexes,
  };
}

export function missingColumns(tab: Tab, table: Table): string[] {
  return tab.columns.map(({ name }) => name).filter((name) => !table.columns.includes(name));
}

/** Teks ditulis mentah. Sel tanda yang sudah beres dikosongkan. */
export function fixRequests(table: Table, fixes: readonly RowFix[]): object[] {
  const cell = (rowIndex: number, column: string, value: string) => ({
    updateCells: {
      start: { sheetId: tabs.transactions.sheetId, rowIndex, columnIndex: table.columns.indexOf(column) },
      rows: [{ values: [value ? { userEnteredValue: { stringValue: value } } : {}] }],
      fields: "userEnteredValue",
    },
  });
  return fixes.flatMap(({ rowIndex, id, check }) => [
    ...(id === undefined ? [] : [cell(rowIndex, "id", id)]),
    ...(check === undefined ? [] : [cell(rowIndex, "cek", check)]),
  ]);
}
