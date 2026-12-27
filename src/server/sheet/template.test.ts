import assert from "node:assert/strict";
import { test } from "node:test";
import { DASHBOARD, defaultCategories, tabs, type Tab } from "./schema.ts";
import { dashboardRequests, dataTabsRequests } from "./template.ts";

type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const data = dataTabsRequests(0, "Asia/Makassar") as Any[];
const find = (key: string) => data.filter((request) => key in request).map((request) => request[key]);
const all = Object.values(tabs) as Tab[];

test("membuat semua tab dengan urutan dan ID yang unik, lalu menghapus tab bawaan", () => {
  assert.deepEqual(
    find("addSheet").map(({ properties }) => properties.title),
    ["Transaksi", "Akun", "Kategori", "Tagihan", "Cicilan", "Utang Piutang", "Rencana", "Rencana Bersama", "_meta"],
  );
  const lastNewTab = data.findLastIndex((request) => "addSheet" in request);
  assert.ok(lastNewTab < data.findIndex((request) => "setDataValidation" in request), "tab dibuat sebelum validasi yang merujuknya");
  assert.equal(new Set([DASHBOARD.sheetId, ...all.map(({ sheetId }) => sheetId)]).size, all.length + 1);
  assert.deepEqual(data.at(-1), { deleteSheet: { sheetId: 0 } });
  assert.equal(find("updateSpreadsheetProperties")[0].properties.timeZone, "Asia/Makassar");
});

test("urutan kolom Transaksi sama dengan docs/ARCHITECTURE.md", () => {
  assert.deepEqual(
    tabs.transactions.columns.map(({ name }) => name),
    ["id", "tanggal", "jenis", "nominal", "akun_asal", "akun_tujuan", "kategori", "metode", "jam", "kaitan", "grup", "mulai_periode", "catatan", "cek"],
  );
});

test("setiap kolom pilihan, tanggal, dan nominal punya validasi yang menolak isi salah", () => {
  const rules = find("setDataValidation");
  const expected = all.flatMap(({ columns }) => columns).filter(({ type }) => type !== "text").length;
  assert.equal(rules.length, expected);
  for (const { rule, range } of rules) {
    assert.equal(rule.strict, true);
    assert.equal(range.startRowIndex, 1);
    assert.notEqual(rule.condition.type, "BOOLEAN", "kotak centang membuat baris kosong terbaca berisi");
    for (const { userEnteredValue } of rule.condition.values ?? []) {
      if (rule.condition.type === "CUSTOM_FORMULA") assert.doesNotMatch(userEnteredValue, /[,;]/);
    }
  }
});

test("isi awal hanya kategori dan versi skema, semuanya teks mentah", () => {
  const written = [...find("updateCells"), ...(dashboardRequests() as Any[]).flatMap((request) => request.updateCells ?? [])];
  for (const { rows } of written) {
    for (const { values } of rows) {
      for (const { userEnteredValue } of values) {
        if (userEnteredValue) assert.deepEqual(Object.keys(userEnteredValue), ["stringValue"]);
      }
    }
  }
  assert.equal(new Set(defaultCategories.map((row) => row.join())).size, defaultCategories.length);
});

test("Dashboard ada di depan dan tidak berisi angka contoh", () => {
  const dashboard = dashboardRequests() as Any[];
  assert.equal(dashboard[0]!.addSheet.properties.index, 0);
  assert.doesNotMatch(JSON.stringify(dashboard.flatMap((request) => request.updateCells?.rows ?? [])), /\d/);
});
