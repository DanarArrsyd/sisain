import { fromSheetDate, isDate } from "../../domain/date.ts";
import { metaKeys, tabs } from "./schema.ts";
import { toCell, toRow, type Table } from "./table.ts";

const paydayRow = (meta: Table) => meta.rows.find(({ kunci }) => kunci === metaKeys.nextPayday);

/** Null kalau belum diisi atau isinya bukan tanggal, karena tab ini tetap bisa diubah pengguna. */
export function readPayday(meta: Table): string | null {
  const value = paydayRow(meta)?.nilai;
  if (typeof value === "number") return fromSheetDate(value);
  return isDate(value) ? value : null;
}

/** Kosong kalau tanggalnya sudah sama. */
export function paydayRequests(meta: Table, date: string): object[] {
  if (readPayday(meta) === date) return [];
  const { sheetId } = tabs.meta;
  const existing = paydayRow(meta);
  if (!existing) return [{ appendCells: { sheetId, rows: [toRow(meta.columns, { kunci: metaKeys.nextPayday, nilai: date })], fields: "userEnteredValue" } }];
  const start = { sheetId, rowIndex: existing.rowIndex, columnIndex: meta.columns.indexOf("nilai") };
  return [{ updateCells: { start, rows: [{ values: [toCell(date)] }], fields: "userEnteredValue" } }];
}
