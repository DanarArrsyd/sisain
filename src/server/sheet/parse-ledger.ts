import { checkTransaction, type RawTransaction, type Unreadable } from "../../domain/check-transaction.ts";
import { fromSheetDate, fromSheetTime } from "../../domain/date.ts";
import { BILL_CATEGORY } from "../../domain/entry-choices.ts";
import type { Account, Bill, Category, Ledger, RowIssue, Transaction } from "../../domain/ledger.ts";
import { isDate, monthOf, monthRange } from "../../domain/date.ts";
import { MAX_AMOUNT } from "../../domain/money.ts";
import { readPayday } from "./meta-rows.ts";
import { accountTypes, directions, kinds, tabs, type Tab } from "./schema.ts";
import type { Cell, SheetRow, Table } from "./table.ts";

export type RowFix = { /** Tab Transaksi kalau kosong. */ tab?: "bills"; rowIndex: number; id?: string; check?: string };
export type LedgerTables = { transactions: Table; accounts: Table; categories: Table; bills: Table; meta: Table };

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

/** Tanggal 31 di bulan pendek tersimpan sebagai akhir bulan, dan tanggal aslinya ada di tiap_tanggal. */
function billDay(dueDate: string, stored: Cell | undefined): number {
  const day = Number(dueDate.slice(8));
  const isEnd = dueDate === monthRange(monthOf(dueDate)).to;
  return isEnd && typeof stored === "number" && Number.isInteger(stored) && stored > day && stored <= 31 ? stored : day;
}

function readBills(table: Table, categories: readonly Category[], createId: () => string) {
  const bills: Bill[] = [];
  const issues: RowIssue[] = [];
  const fixes: RowFix[] = [];
  const rowIndexes = new Map<string, number>();
  for (const row of table.rows) {
    if (!hasContent(row)) continue;
    let id = text(row.id);
    if (id === null || rowIndexes.has(id)) {
      id = createId();
      fixes.push({ tab: "bills", rowIndex: row.rowIndex, id });
    }
    rowIndexes.set(id, row.rowIndex);

    const name = text(row.nama);
    const amount = row.nominal;
    const dueDate = readDate(row.tanggal_jatuh_tempo);
    const category = text(row.kategori) ?? BILL_CATEGORY;
    const problem =
      name === null ? "Nama tagihan kosong"
      : typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0 || amount > MAX_AMOUNT ? "Nominal harus angka bulat lebih dari 0"
      : typeof dueDate !== "string" ? "Tanggal jatuh tempo kosong atau tidak terbaca"
      : category !== BILL_CATEGORY && !categories.some((item) => item.name === category && item.direction === "out") ? `Kategori "${category}" tidak ada di daftar kategori keluar`
      : null;
    if (problem) issues.push({ tab: tabs.bills.title, row: row.rowIndex + 1, problem });
    else {
      bills.push({
        id,
        name: name!,
        amount: amount as number,
        category,
        dueDate: dueDate as string,
        day: billDay(dueDate as string, row.tiap_tanggal),
        recurring: row.berulang !== false,
        active: row.aktif !== false,
      });
    }
  }
  return { bills, issues, fixes, rowIndexes };
}

/** Baris yang isinya sudah dihapus pengguna, tetapi ID atau tandanya tertinggal, dianggap kosong. */
const hasContent = (row: SheetRow) =>
  Object.entries(row).some(([name, cell]) => !["id", "cek", "rowIndex"].includes(name) && text(cell) !== null);

/** Membaca tab-tab yang dibutuhkan menjadi catatan yang bisa dihitung, beserta sel yang perlu diperbaiki app dan letak setiap ID, termasuk baris yang salah. */
export function parseLedger(tables: LedgerTables, today: string, createId: () => string): { ledger: Ledger; fixes: RowFix[]; rowIndexes: Map<string, number>; billRows: Map<string, number> } {
  const { accounts, issues: accountIssues } = readAccounts(tables.accounts);
  const { categories, issues: categoryIssues } = readCategories(tables.categories);
  const { bills, issues: billIssues, fixes: billFixes, rowIndexes: billRows } = readBills(tables.bills, categories, createId);
  const transactions: Transaction[] = [];
  const transactionIssues: RowIssue[] = [];
  const fixes: RowFix[] = [...billFixes];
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
    ledger: { accounts, categories, transactions, bills, issues: [...accountIssues, ...categoryIssues, ...billIssues, ...transactionIssues], nextPayday: readPayday(tables.meta) },
    fixes,
    rowIndexes,
    billRows,
  };
}

export function missingColumns(tab: Tab, table: Table): string[] {
  return tab.columns.filter(({ since }) => since === undefined).map(({ name }) => name).filter((name) => !table.columns.includes(name));
}

/** Teks ditulis mentah. Sel tanda yang sudah beres dikosongkan. */
export function fixRequests(tables: Pick<LedgerTables, "transactions" | "bills">, fixes: readonly RowFix[]): object[] {
  const cell = (tab: "transactions" | "bills", rowIndex: number, column: string, value: string) => ({
    updateCells: {
      start: { sheetId: tabs[tab].sheetId, rowIndex, columnIndex: tables[tab].columns.indexOf(column) },
      rows: [{ values: [value ? { userEnteredValue: { stringValue: value } } : {}] }],
      fields: "userEnteredValue",
    },
  });
  return fixes.flatMap(({ tab: name, rowIndex, id, check }) => {
    const tab = name ?? "transactions";
    return [
      ...(id === undefined ? [] : [cell(tab, rowIndex, "id", id)]),
      ...(check === undefined ? [] : [cell(tab, rowIndex, "cek", check)]),
    ];
  });
}
