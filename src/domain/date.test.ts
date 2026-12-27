import assert from "node:assert/strict";
import { test } from "node:test";
import { fromSheetDate, fromSheetTime, isDate, timeIn, toSheetDate, toSheetTime, todayIn } from "./date.ts";

test("hari ini mengikuti zona waktu pengguna, bukan server", () => {
  const now = new Date("2026-12-27T16:30:00Z");
  assert.equal(todayIn("Asia/Jakarta", now), "2026-12-27");
  assert.equal(todayIn("Asia/Makassar", now), "2026-12-28");
  assert.equal(todayIn("Asia/Jayapura", now), "2026-12-28");
});

test("hanya tanggal yang benar-benar ada yang diterima", () => {
  for (const value of ["2026-12-27", "2028-02-29", "2027-01-31"]) assert.equal(isDate(value), true, value);
  for (const value of ["2027-02-29", "2026-13-01", "2026-12-32", "27-12-2026", "2026-1-1", "0000-01-01", "", null, 20261227]) {
    assert.equal(isDate(value), false, String(value));
  }
});

test("tanggal diubah ke nomor tanggal Google Sheet", () => {
  assert.equal(toSheetDate("1899-12-30"), 0);
  assert.equal(toSheetDate("2026-12-27"), 46_383);
  assert.equal(toSheetDate("2027-01-31"), 46_418);
});

test("nomor tanggal dan jam Google Sheet dibaca balik", () => {
  assert.equal(fromSheetDate(46_383), "2026-12-27");
  assert.equal(fromSheetDate(46_383.9), "2026-12-27");
  assert.equal(fromSheetDate(1e12), null);
  assert.equal(fromSheetTime(0.5277777777777778), "12:40");
  assert.equal(fromSheetTime(0), "00:00");
  assert.equal(fromSheetTime(0.99999), "23:59");
  assert.equal(fromSheetTime(46_151), null);
});

test("jam mengikuti zona waktu pengguna", () => {
  assert.equal(timeIn("Asia/Makassar", new Date("2026-12-27T16:05:00Z")), "00:05");
});

test("setiap menit dalam sehari kembali sama setelah ditulis ke Sheet", () => {
  for (let minute = 0; minute < 1_440; minute++) {
    const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
    assert.equal(fromSheetTime(toSheetTime(time)), time);
  }
});
