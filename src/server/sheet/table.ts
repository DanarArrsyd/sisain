export type Cell = string | number | boolean;
export type SheetRow = Record<string, Cell | undefined> & { rowIndex: number };
export type Table = { columns: string[]; rows: SheetRow[]; /** Jumlah kolom yang terpakai, termasuk yang tidak punya nama. */ width: number };

/** Kolom dikenali dari nama header, karena pengguna bebas menggeser urutannya. */
export function readTable(values: Cell[][] = []): Table {
  const [header = [], ...body] = values;
  const columns = header.map((name) => String(name).trim());
  const rows = body.flatMap((cells, index) => {
    if (cells.every((cell) => cell === "")) return [];
    const entries = columns.map((name, position) => [name, cells[position] === "" ? undefined : cells[position]] as const);
    return [{ ...Object.fromEntries(entries), rowIndex: index + 1 } as SheetRow];
  });
  return { columns, rows, width: Math.max(0, ...values.map((cells) => cells.length)) };
}

export class MissingColumnError extends Error {
  override name = "MissingColumnError";
}

export function toCell(value: Cell | undefined): { userEnteredValue?: { numberValue: number } | { boolValue: boolean } | { stringValue: string } } {
  if (value === undefined) return {};
  if (typeof value === "number") return { userEnteredValue: { numberValue: value } };
  if (typeof value === "boolean") return { userEnteredValue: { boolValue: value } };
  return { userEnteredValue: { stringValue: value } };
}

/** Menyusun satu baris mengikuti urutan kolom di Sheet. Teks ditulis mentah, jadi "=" tidak menjadi rumus. */
export function toRow(columns: string[], values: Record<string, Cell>) {
  for (const name of Object.keys(values)) {
    if (!columns.includes(name)) throw new MissingColumnError(name);
  }
  return {
    values: columns.map((name) => toCell(values[name])),
  };
}
