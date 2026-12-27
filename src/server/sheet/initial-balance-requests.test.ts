import assert from "node:assert/strict";
import { test } from "node:test";
import { initialBalanceRequests } from "./initial-balance-requests.ts";
import { MissingColumnError, readTable, toRow } from "./table.ts";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const header = ["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"];
const today = "2026-12-27";
const input = { bank: 3_000_000, cash: 0, nextPayday: "2027-01-10" };
const emptyMeta = readTable([["kunci", "nilai"], ["versi_skema", "1"]]);
const filled = readTable([header, ["M-Banking", "bank", 3_000_000, 46_383, true], ["Cash", "tunai", 0, 46_383, true]]);
const build = (accounts = readTable([header]), meta = emptyMeta, values = input) =>
  initialBalanceRequests(accounts, meta, values, today) as Any[] | null;
const cells = (row: Any) => row.values.map((cell: Any) => cell.userEnteredValue && Object.values(cell.userEnteredValue)[0]);

test("menulis M-Banking, Cash, dan perkiraan gajian dalam satu batch", () => {
  const [accounts, meta] = build()!;
  assert.deepEqual(accounts!.appendCells.rows.map(cells), [
    ["M-Banking", "bank", 3_000_000, 46_383, true],
    ["Cash", "tunai", 0, 46_383, true],
  ]);
  assert.deepEqual(meta!.appendCells.rows.map(cells), [["perkiraan_gajian", "2027-01-10"]]);
});

test("mengikuti urutan kolom di Sheet, termasuk kolom tambahan pengguna", () => {
  const moved = readTable([["saldo_awal", "warna", "nama", "ikut_dihitung", "tipe", "tanggal_saldo_awal"]]);
  assert.deepEqual(cells(build(moved)![0]!.appendCells.rows[0]), [3_000_000, undefined, "M-Banking", true, "bank", 46_383]);
});

test("pengiriman ulang dengan isi sama tidak menulis apa pun", () => {
  const meta = readTable([["kunci", "nilai"], ["perkiraan_gajian", "2027-01-10"]]);
  assert.deepEqual(build(filled, meta), []);
});

test("saldo yang sudah ada tidak ditimpa", () => {
  assert.equal(build(filled, emptyMeta, { ...input, bank: 1 }), null);
});

test("akun lain milik pengguna dibiarkan, dan hanya yang belum ada yang ditambah", () => {
  const accounts = readTable([header, ["BCA", "bank", 5, 46_383, true], ["Cash", "tunai", 0, 46_383, true]]);
  assert.deepEqual(build(accounts)![0]!.appendCells.rows.map((row: Any) => cells(row)[0]), ["M-Banking"]);
});

test("perkiraan gajian boleh kosong, dan yang lama diganti di barisnya sendiri", () => {
  assert.equal(build(undefined, undefined, { ...input, nextPayday: null as never })!.length, 1);
  const meta = readTable([["kunci", "nilai"], ["versi_skema", "1"], ["perkiraan_gajian", "2027-01-01"]]);
  assert.equal(build(filled, meta)![0]!.updateCells.start.rowIndex, 2);
});

test("baris kosong dilewati dan nomor barisnya tetap benar", () => {
  const table = readTable([["nama"], ["A"], [], [""], ["B"]]);
  assert.deepEqual(table.rows, [{ nama: "A", rowIndex: 1 }, { nama: "B", rowIndex: 4 }]);
});

test("kolom yang hilang dilaporkan, dan teks berawalan = tetap teks", () => {
  assert.throws(() => build(readTable([["nama"]])), MissingColumnError);
  assert.deepEqual(toRow(["a"], { a: "=1+1" }), { values: [{ userEnteredValue: { stringValue: "=1+1" } }] });
});
