import assert from "node:assert/strict";
import { test } from "node:test";
import { checkTransaction } from "./check-transaction.ts";
import { checkEdit, draftOf, editedRows, type IncomeEdit } from "./edit-entry.ts";
import type { Account, Transaction } from "./ledger.ts";
import { checkEntry, entryTransactions, type Entry } from "./new-entry.ts";
import { nextPaydayAfter, periods, suggestPayday } from "./period.ts";

const accounts: Account[] = [
  { name: "M-Banking", type: "bank", openingBalance: 0, openingDate: "2026-12-01", counted: true },
  { name: "GoPay", type: "ewallet", openingBalance: 0, openingDate: "2027-01-20", counted: true },
];
const categories = [{ name: "Gaji", direction: "in" }, { name: "Bonus", direction: "in" }] as const;
const today = "2027-02-10";
const context = { today, accounts, categories };
const salary = (id: string, date: string, startsPeriod: boolean | null = true, rest = {}) =>
  ({ id, date, time: null, kind: "income", amount: 5_000_000, from: null, to: "M-Banking", category: "Gaji", method: null, link: null, group: null, startsPeriod, note: null, ...rest }) as Transaction;
const spans = (transactions: Transaction[], day = today) => periods({ accounts, transactions }, day).map(({ from, to }) => `${from.slice(5)} ${to.slice(5)}`);

test("perkiraan gajian berikutnya sesuai tabel di docs/RULES.md", () => {
  const table = [["2026-12-28", "2027-01-31"], ["2026-12-31", "2027-01-31"], ["2027-01-02", "2027-01-31"], ["2027-01-16", "2027-01-31"], ["2027-01-17", "2027-02-28"], ["2028-01-20", "2028-02-29"]];
  for (const [date, expected] of table) assert.equal(nextPaydayAfter(date!), expected);
  // Gaji lama yang baru dicatat tidak menyarankan tanggal yang sudah lewat.
  assert.equal(suggestPayday("2026-12-01", "2027-02-10"), "2027-02-28");
  assert.equal(suggestPayday("2027-02-02", "2027-02-10"), "2027-02-28");
});

test("angka uji periode di docs/RULES.md", () => {
  const first = salary("a", "2026-12-28");
  const late = salary("b", "2027-01-05", false);
  assert.deepEqual(spans([]), ["12-01 02-10"]);
  assert.deepEqual(spans([first]), ["12-01 12-27", "12-28 02-10"]);
  assert.deepEqual(spans([first, late]), ["12-01 12-27", "12-28 02-10"]);
  assert.deepEqual(spans([salary("c", "2027-02-02"), first, late]), ["12-01 12-27", "12-28 02-01", "02-02 02-10"]);
  assert.deepEqual(spans([salary("c", "2027-01-29"), first, late]), ["12-01 12-27", "12-28 01-28", "01-29 02-10"]);
  assert.deepEqual(spans([salary("c", "2027-01-29"), late]), ["12-01 01-28", "01-29 02-10"]);
});

test("gaji di tanggal saldo awal dan dua gaji di hari yang sama tidak menambah periode", () => {
  assert.deepEqual(spans([salary("a", "2026-12-01")]), ["12-01 02-10"]);
  assert.deepEqual(spans([salary("a", "2027-01-29"), salary("b", "2027-01-29")]), ["12-01 01-28", "01-29 02-10"]);
  assert.deepEqual(spans([salary("a", "2027-02-10")]), ["12-01 02-09", "02-10 02-10"]);
});

test("gaji di Sheet: kosong berarti mulai periode, FALSE tidak, dan centang di kategori lain diabaikan", () => {
  const read = (startsPeriod: boolean | null, category = "Gaji") => {
    const result = checkTransaction(salary("a", "2027-01-29", startsPeriod, { category }), context);
    return result.ok && result.transaction.startsPeriod;
  };
  assert.deepEqual([read(null), read(true), read(false), read(true, "Bonus"), read(null, "Bonus")], [true, true, false, false, false]);
});

const entry: Entry = { kind: "salary", id: "00000000-0000-4000-8000-000000000001", date: "2027-02-02", time: "08:00", amount: 5_000_000, to: "M-Banking", note: null, startsPeriod: true, nextPayday: "2027-02-28" };

test("mencatat gaji menulis satu baris Masuk, dan isian yang salah menyebut kolomnya", () => {
  const [row, ...others] = entryTransactions(entry);
  assert.deepEqual([row!.kind, row!.category, row!.startsPeriod, others.length], ["income", "Gaji", true, 0]);
  const field = (changes: object) => {
    const result = checkEntry({ ...entry, ...changes }, context);
    return result.ok ? null : result.field;
  };
  assert.equal(field({}), null);
  assert.equal(field({ nextPayday: null }), null);
  assert.equal(field({ nextPayday: today }), null);
  assert.equal(field({ nextPayday: "2027-02-09" }), "payday");
  assert.equal(field({ nextPayday: "2027-02-30" }), "payday");
  assert.equal(field({ startsPeriod: false }), "payday");
  assert.equal(field({ startsPeriod: false, nextPayday: null }), null);
  assert.equal(field({ startsPeriod: "ya" }), "entry");
  assert.equal(field({ to: "Bukan akun" }), "to");
  // Gaji lewat form biasa akan kehilangan penanda periodenya.
  assert.equal(field({ kind: "income", category: "Gaji" }), "category");
  const created = checkEntry(entry, { ...context, categories: [] });
  assert.deepEqual(created.ok && created.newCategory, { name: "Gaji", direction: "in" });
});

test("gaji bisa diubah, dan kategori lain tidak memulai periode", () => {
  const rows = [salary("ketikan", "2027-01-29", false)];
  const draft = draftOf(rows, accounts) as IncomeEdit;
  assert.equal(draft.startsPeriod, false);
  assert.deepEqual(editedRows(rows, draft), rows);
  assert.equal(checkEdit(rows, { ...draft, startsPeriod: true }, context).ok, true);
  assert.equal(checkEdit(rows, { ...draft, startsPeriod: "ya" }, context).ok, false);
  assert.equal(editedRows(rows, { ...draft, startsPeriod: true })[0]!.startsPeriod, true);
  assert.equal(editedRows(rows, { ...draft, startsPeriod: true, category: "Bonus" })[0]!.startsPeriod, false);
});
