import assert from "node:assert/strict";
import { test } from "node:test";
import { balances } from "../../domain/ledger.ts";
import { fixRequests, missingColumns, parseLedger } from "./parse-ledger.ts";
import { defaultCategories, tabs } from "./schema.ts";
import { readTable, type Cell } from "./table.ts";

const header = tabs.transactions.columns.map(({ name }) => name);
const day = 46_383; // 2026-12-27
type Row = Partial<Record<string, Cell>>;
const accounts = readTable([
  ["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"],
  ["M-Banking", "bank", 3_000_000, day, true],
  ["Cash", "tunai", 0, day, true],
]);
const categories = readTable([["nama", "arah", "budget"], ...defaultCategories.map((row) => [...row])]);
const sheet = (rows: Row[], columns: string[] = header) => readTable([columns, ...rows.map((row) => columns.map((name) => row[name] ?? ""))]);
const parse = (rows: Row[], columns?: string[], overrides = {}) => {
  let next = 0;
  return parseLedger({ transactions: sheet(rows, columns), accounts, categories, bills: readTable(), meta: readTable([["kunci", "nilai"]]), ...overrides }, "2026-12-27", () => `baru-${++next}`);
};
const withdraw: Row = { id: "1", tanggal: day, jenis: "Pindah", nominal: 500_000, akun_asal: "M-Banking", akun_tujuan: "Cash", jam: 0.5, catatan: "Tarik tunai" };
const lunch: Row = { id: "2", tanggal: day, jenis: "Keluar", nominal: 25_000, akun_asal: "Cash", kategori: "Makan", metode: "Cash" };
const qris: Row = { id: "3", tanggal: day, jenis: "Keluar", nominal: 40_000, akun_asal: "M-Banking", kategori: "Makan", metode: "QRIS", jam: 0.5277777777777778 };

test("angka uji baris 1 sampai 3 dari Sheet menghasilkan saldo yang sama", () => {
  const { ledger, fixes } = parse([withdraw, lunch, qris]);
  const result = balances(ledger.accounts, ledger.transactions);
  assert.deepEqual([result.get("M-Banking"), result.get("Cash")], [2_460_000, 475_000]);
  assert.deepEqual(ledger.issues, []);
  assert.deepEqual(fixes, []);
  assert.equal(ledger.transactions[2]!.time, "12:40");
});

test("urutan baris dan kolom di Sheet tidak mengubah hasil", () => {
  const { ledger } = parse([qris, withdraw, lunch], ["warna", ...header].reverse());
  assert.equal(balances(ledger.accounts, ledger.transactions).get("M-Banking"), 2_460_000);
});

test("baris tanpa ID dan baris salinan mendapat ID baru, yang lama tetap", () => {
  const { ledger, fixes } = parse([withdraw, { ...lunch, id: "" }, qris, { ...qris }]);
  assert.deepEqual(ledger.transactions.map(({ id }) => id), ["1", "baru-1", "3", "baru-2"]);
  assert.deepEqual(fixes, [{ rowIndex: 2, id: "baru-1" }, { rowIndex: 4, id: "baru-2" }]);
});

test("baris salah ditandai, tidak dihitung, dan nomor barisnya sesuai Sheet", () => {
  const { ledger, fixes } = parse([withdraw, {}, { ...lunch, nominal: "" }, { ...qris, akun_asal: "Mbanking" }, { ...qris, id: "5", tanggal: "31 Feb" }]);
  assert.deepEqual(ledger.issues, [
    { tab: "Transaksi", row: 4, problem: "Nominal kosong" },
    { tab: "Transaksi", row: 5, problem: 'Akun "Mbanking" tidak ada di daftar akun' },
    { tab: "Transaksi", row: 6, problem: "Tanggal tidak terbaca: 31 Feb" },
  ]);
  assert.deepEqual(fixes.map(({ check }) => check), ledger.issues.map(({ problem }) => problem));
  assert.equal(ledger.transactions.length, 1);
});

test("tanda dihapus setelah baris dibetulkan atau dikosongkan", () => {
  const { fixes } = parse([{ ...lunch, cek: "Nominal kosong" }, { id: "9", cek: "Nominal kosong" }, { id: "8" }]);
  assert.deepEqual(fixes, [{ rowIndex: 1, check: "" }, { rowIndex: 2, check: "" }]);
});

test("akun dan kategori yang salah dilaporkan, akun tidak dihitung", () => {
  const { ledger } = parse([], undefined, {
    accounts: readTable([
      ["nama", "tipe", "saldo_awal", "tanggal_saldo_awal", "ikut_dihitung"],
      ["BCA", "bank", 100, day, false],
      ["BCA", "bank", 5, day, true],
      ["OVO", "dompet", 5, day, true],
      ["Cash", "tunai", 1.5, day, true],
    ]),
    categories: readTable([["nama", "arah"], ["Makan", "luar"]]),
  });
  assert.deepEqual(ledger.accounts, [{ name: "BCA", type: "bank", openingBalance: 100, openingDate: "2026-12-27", counted: false }]);
  assert.deepEqual(ledger.issues.map(({ tab, row }) => `${tab} ${row}`), ["Akun 3", "Akun 4", "Akun 5", "Kategori 2"]);
});

test("kolom wajib yang hilang disebutkan", () => {
  assert.deepEqual(missingColumns(tabs.transactions, sheet([], header.filter((name) => name !== "nominal" && name !== "cek"))), ["nominal", "cek"]);
});

test("perbaikan ditulis sebagai teks mentah di kolom yang benar", () => {
  const table = sheet([lunch], ["cek", "id", "tanggal"]);
  assert.deepEqual(fixRequests({ transactions: table, bills: table }, [{ rowIndex: 3, id: "=x", check: "" }]), [
    { updateCells: { start: { sheetId: 2, rowIndex: 3, columnIndex: 1 }, rows: [{ values: [{ userEnteredValue: { stringValue: "=x" } }] }], fields: "userEnteredValue" } },
    { updateCells: { start: { sheetId: 2, rowIndex: 3, columnIndex: 0 }, rows: [{ values: [{}] }], fields: "userEnteredValue" } },
  ]);
});
