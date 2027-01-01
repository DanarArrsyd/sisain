import { toSheetDate } from "../../domain/date.ts";
import type { Bill } from "../../domain/ledger.ts";
import { versionRequests } from "./meta-rows.ts";
import type { LedgerTables } from "./parse-ledger.ts";
import { tabs, type Column } from "./schema.ts";
import { MissingColumnError, toCell, toRow, type Cell } from "./table.ts";
import { addColumnsRequests } from "./template.ts";

const { sheetId } = tabs.bills;
const billColumns: readonly Column[] = tabs.bills.columns;
/** Pembacaan Sheet berhenti di kolom Z. */
const MAX_COLUMNS = 26;

/** Undefined berarti selnya dikosongkan. */
const billCells = ({ id, name, amount, category, dueDate, day, recurring, active }: Bill): Record<string, Cell | undefined> => ({
  id,
  nama: name,
  nominal: amount,
  tanggal_jatuh_tempo: toSheetDate(dueDate),
  aktif: active,
  kategori: category,
  berulang: recurring,
  tiap_tanggal: day === Number(dueDate.slice(8)) ? undefined : day,
});

/**
 * Menambah kolom versi 2 yang belum ada, bersama nomor versinya. Kosong kalau Sheet sudah lengkap, jadi aman diulang.
 * Null kalau kolom barunya tidak akan terbaca.
 */
export function migrateBills({ bills, meta }: Pick<LedgerTables, "bills" | "meta">): { requests: object[]; columns: string[] } | null {
  const missing = billColumns.filter(({ name, since }) => since !== undefined && !bills.columns.includes(name));
  const start = Math.max(bills.width, bills.columns.length);
  if (missing.length && start + missing.length > MAX_COLUMNS) return null;
  const columns = missing.length ? [...bills.columns, ...Array<string>(start - bills.columns.length).fill(""), ...missing.map(({ name }) => name)] : bills.columns;
  return { requests: [...(missing.length ? addColumnsRequests(sheetId, missing, start) : []), ...versionRequests(meta)], columns };
}

/** Null punya arti yang sama dengan migrateBills. */
export function addBillRequests(tables: LedgerTables, bill: Bill): object[] | null {
  const migration = migrateBills(tables);
  if (!migration) return null;
  const cells = Object.fromEntries(Object.entries(billCells(bill)).filter((entry): entry is [string, Cell] => entry[1] !== undefined));
  return [...migration.requests, { appendCells: { sheetId, rows: [toRow(migration.columns, cells)], fields: "userEnteredValue" } }];
}

/** Dibandingkan dengan isi selnya, bukan dengan tagihan yang terbaca, karena sel kosong punya arti bawaan. */
export function editBillRequests(tables: LedgerTables, rowIndex: number, bill: Bill): object[] | null {
  const migration = migrateBills(tables);
  if (!migration) return null;
  const row = tables.bills.rows.find((item) => item.rowIndex === rowIndex);
  const cells = Object.entries(billCells(bill)).flatMap(([name, value]) => {
    if (row?.[name] === value) return [];
    const columnIndex = migration.columns.indexOf(name);
    if (columnIndex < 0) throw new MissingColumnError(name);
    return [{ updateCells: { start: { sheetId, rowIndex, columnIndex }, rows: [{ values: [toCell(value)] }], fields: "userEnteredValue" } }];
  });
  return [...migration.requests, ...cells];
}
