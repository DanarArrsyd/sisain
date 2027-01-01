import { fromSheetDate, isDate } from "../../domain/date.ts";
import { SCHEMA_VERSION, metaKeys, tabs } from "./schema.ts";
import { toCell, toRow, type Table } from "./table.ts";

const rowOf = (meta: Table, key: string) => meta.rows.find(({ kunci }) => kunci === key);

function writeRequests(meta: Table, key: string, value: string): object[] {
  const { sheetId } = tabs.meta;
  const existing = rowOf(meta, key);
  if (!existing) return [{ appendCells: { sheetId, rows: [toRow(meta.columns, { kunci: key, nilai: value })], fields: "userEnteredValue" } }];
  const start = { sheetId, rowIndex: existing.rowIndex, columnIndex: meta.columns.indexOf("nilai") };
  return [{ updateCells: { start, rows: [{ values: [toCell(value)] }], fields: "userEnteredValue" } }];
}

/** Kosong kalau versinya sudah sama atau lebih baru. */
export function versionRequests(meta: Table): object[] {
  return Number(rowOf(meta, metaKeys.schemaVersion)?.nilai) >= SCHEMA_VERSION ? [] : writeRequests(meta, metaKeys.schemaVersion, String(SCHEMA_VERSION));
}

/** Null kalau belum diisi atau isinya bukan tanggal, karena tab ini tetap bisa diubah pengguna. */
export function readPayday(meta: Table): string | null {
  const value = rowOf(meta, metaKeys.nextPayday)?.nilai;
  if (typeof value === "number") return fromSheetDate(value);
  return isDate(value) ? value : null;
}

/** Kosong kalau tanggalnya sudah sama. */
export function paydayRequests(meta: Table, date: string): object[] {
  if (readPayday(meta) === date) return [];
  return writeRequests(meta, metaKeys.nextPayday, date);
}
