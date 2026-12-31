import assert from "node:assert/strict";
import { test } from "node:test";
import { paydayRequests, readPayday } from "./meta-rows.ts";
import { readTable, type Cell } from "./table.ts";

const meta = (...rows: Cell[][]) => readTable([["kunci", "nilai", "catatanku"], ["versi_skema", "1"], ...rows]);

test("perkiraan gajian terbaca dari teks maupun tanggal Sheet, dan yang bukan tanggal dianggap belum diisi", () => {
  assert.equal(readPayday(meta()), null);
  for (const [value, expected] of [["2027-01-31", "2027-01-31"], [46_418, "2027-01-31"], ["akhir bulan", null], ["", null], [true, null]] as const) {
    assert.equal(readPayday(meta(["perkiraan_gajian", value])), expected);
  }
});

test("hanya sel nilainya yang diganti, dan tanggal yang sama tidak ditulis lagi", () => {
  const table = meta(["perkiraan_gajian", "2027-01-31", "punya saya"]);
  assert.deepEqual(paydayRequests(table, "2027-01-31"), []);
  assert.deepEqual(paydayRequests(table, "2027-02-28"), [
    { updateCells: { start: { sheetId: 10, rowIndex: 2, columnIndex: 1 }, rows: [{ values: [{ userEnteredValue: { stringValue: "2027-02-28" } }] }], fields: "userEnteredValue" } },
  ]);
  assert.equal("appendCells" in paydayRequests(meta(), "2027-02-28")[0]!, true);
});
