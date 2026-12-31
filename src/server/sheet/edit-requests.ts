import type { Category, Transaction } from "../../domain/ledger.ts";
import { entryRequests, transactionCells } from "./entry-requests.ts";
import type { LedgerTables } from "./parse-ledger.ts";
import { tabs } from "./schema.ts";
import { MissingColumnError, toCell } from "./table.ts";

const { sheetId } = tabs.transactions;

/** Hanya sel yang berubah, supaya rumus, format, dan kolom tambahan milik pengguna tidak tersentuh. */
function cellRequests(columns: string[], rowIndex: number, before: Transaction, after: Transaction): object[] {
  const [old, wanted] = [transactionCells(before), transactionCells(after)];
  return [...new Set([...Object.keys(old), ...Object.keys(wanted)])].flatMap((name) => {
    if (old[name] === wanted[name]) return [];
    const columnIndex = columns.indexOf(name);
    if (columnIndex < 0) throw new MissingColumnError(name);
    return [{ updateCells: { start: { sheetId, rowIndex, columnIndex }, rows: [{ values: [toCell(wanted[name])] }], fields: "userEnteredValue" } }];
  });
}

/** Dari bawah ke atas, supaya nomor baris yang belum dihapus tidak bergeser. Harus di urutan terakhir batch. */
export function deleteRequests(rowIndexes: readonly number[]): object[] {
  return [...rowIndexes]
    .sort((a, b) => b - a)
    .map((startIndex) => ({ deleteDimension: { range: { sheetId, dimension: "ROWS", startIndex, endIndex: startIndex + 1 } } }));
}

export function editRequests(
  tables: LedgerTables,
  rowIndexes: ReadonlyMap<string, number>,
  before: readonly Transaction[],
  after: readonly Transaction[],
  newCategory: Category | null,
): object[] {
  const old = new Map(before.map((row) => [row.id, row]));
  const kept = new Set(after.map(({ id }) => id));
  const added = after.filter(({ id }) => !old.has(id));
  return [
    ...after.flatMap((row) => (old.has(row.id) ? cellRequests(tables.transactions.columns, rowIndexes.get(row.id!)!, old.get(row.id)!, row) : [])),
    ...(added.length || newCategory ? entryRequests(tables, added, newCategory) : []),
    ...deleteRequests(before.flatMap(({ id }) => (kept.has(id) ? [] : [rowIndexes.get(id!)!]))),
  ];
}
