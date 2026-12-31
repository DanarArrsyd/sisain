import assert from "node:assert/strict";
import { test } from "node:test";
import { draftOf, editedRows, type EditDraft } from "../../domain/edit-entry.ts";
import { sameTransactions } from "../../domain/new-entry.ts";
import { deleteRequests, editRequests } from "./edit-requests.ts";
import { parseLedger } from "./parse-ledger.ts";
import { tabs } from "./schema.ts";
import { readTable, type Cell } from "./table.ts";

type Request = {
  updateCells?: { start: { rowIndex: number; columnIndex: number }; rows: { values: { userEnteredValue?: Record<string, Cell> }[] }[] };
  appendCells?: { rows: { values: { userEnteredValue?: Record<string, Cell> }[] }[] };
  deleteDimension?: { range: { startIndex: number; endIndex: number } };
};
const day = 46_383; // 2026-12-27
const names = (tab: { columns: readonly { name: string }[] }) => tab.columns.map(({ name }) => name);
const accounts = readTable([names(tabs.accounts), ["M-Banking", "bank", 3_000_000, day, true], ["Cash", "tunai", 0, day, true]]);
const categories = readTable([names(tabs.categories), ["Makan", "keluar", ""], ["Biaya admin", "keluar", ""]]);
// Kolomnya digeser, dan ada kolom milik pengguna.
const columns = ["warna", ...names(tabs.transactions)].reverse();
const row = (values: Record<string, Cell>) => columns.map((name) => values[name] ?? "");
const sheet = () => [
  columns,
  row({ id: "a", tanggal: day, jenis: "Keluar", nominal: 1_000, akun_asal: "Cash", kategori: "Makan", warna: "merah" }),
  row({ id: "t", tanggal: day, jenis: "Pindah", nominal: 500_000, akun_asal: "M-Banking", akun_tujuan: "Cash", grup: "t", catatan: "Tarik tunai", warna: "biru" }),
  row({ id: "b", tanggal: day, jenis: "Keluar", nominal: 2_000, akun_asal: "Cash", kategori: "Makan" }),
  row({ id: "t-biaya", tanggal: day, jenis: "Keluar", nominal: 6_500, akun_asal: "M-Banking", kategori: "Biaya admin", grup: "t" }),
];
const cells = (values: { userEnteredValue?: Record<string, Cell> }[]) => values.map(({ userEnteredValue }) => (userEnteredValue ? Object.values(userEnteredValue)[0]! : ""));
const read = (rows: Cell[][]) => {
  const tables = { transactions: readTable(rows), accounts, categories, bills: readTable(), meta: readTable([["kunci", "nilai"]]) };
  return { tables, ...parseLedger(tables, "2026-12-27", () => "baru") };
};

/** Menjalankan permintaan berurutan seperti Google. */
function apply(rows: Cell[][], requests: object[]) {
  for (const { updateCells, appendCells, deleteDimension } of requests as Request[]) {
    if (updateCells) rows[updateCells.start.rowIndex]![updateCells.start.columnIndex] = cells(updateCells.rows[0]!.values)[0]!;
    if (appendCells) rows.push(...appendCells.rows.map(({ values }) => cells(values)));
    if (deleteDimension) rows.splice(deleteDimension.range.startIndex, deleteDimension.range.endIndex - deleteDimension.range.startIndex);
  }
  return rows;
}
function edit(changes: Partial<EditDraft>) {
  const { tables, ledger, rowIndexes } = read(sheet());
  const before = ["t", "t-biaya"].map((id) => ledger.transactions.find((entry) => entry.id === id)!);
  const after = editedRows(before, { ...draftOf(before, ledger.accounts)!, ...changes } as EditDraft);
  const requests = editRequests(tables, rowIndexes, before, after, null) as Request[];
  const rows = apply(sheet(), requests);
  return { requests, rows, after, written: read(rows).ledger.transactions.filter(({ id }) => id?.startsWith("t")) };
}

test("ubah hanya menulis sel yang berubah, di baris yang benar", () => {
  const { requests, rows, after, written } = edit({ amount: 400_000 });
  assert.deepEqual(requests.map(({ updateCells }) => updateCells?.start), [{ sheetId: 2, rowIndex: 2, columnIndex: columns.indexOf("nominal") }]);
  assert.equal(sameTransactions(written, after), true);
  assert.deepEqual([rows[1], rows[3], rows[4]], [sheet()[1], sheet()[3], sheet()[4]]);
  assert.equal(rows[2]![columns.indexOf("warna")], "biru");
});

test("biaya Rp0 menghapus baris biayanya saja, setelah sel lain ditulis", () => {
  const { requests, rows, after, written } = edit({ fee: 0 } as Partial<EditDraft>);
  assert.deepEqual(requests.map((request) => Object.keys(request)[0]), ["updateCells", "deleteDimension"]);
  assert.equal(sameTransactions(written, after), true);
  assert.deepEqual(rows.slice(1).map((cell) => cell[columns.indexOf("id")]), ["a", "t", "b"]);
});

test("hapus membuang baris dari bawah ke atas, dan baris lain tetap utuh", () => {
  const requests = deleteRequests([2, 4]) as Request[];
  assert.deepEqual(requests.map(({ deleteDimension }) => deleteDimension!.range.startIndex), [4, 2]);
  assert.deepEqual(apply(sheet(), requests), [sheet()[0], sheet()[1], sheet()[3]]);
});

test("letak ID memakai baris pertama yang berisi, dan baris yang salah tetap tercatat", () => {
  const rows = [columns, row({ id: "a" }), ...sheet().slice(1), row({ id: "a", tanggal: day, jenis: "Keluar", nominal: 9 }), row({ id: "salah", nominal: 5 })];
  const { rowIndexes, ledger } = read(rows);
  assert.deepEqual([rowIndexes.get("a"), rowIndexes.get("salah")], [2, 7]);
  assert.equal(ledger.transactions.some(({ id }) => id === "salah"), false);
});
