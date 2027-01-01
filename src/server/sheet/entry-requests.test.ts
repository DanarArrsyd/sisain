import assert from "node:assert/strict";
import { test } from "node:test";
import { entryTransactions, sameTransactions, type Entry } from "../../domain/new-entry.ts";
import { entryRequests } from "./entry-requests.ts";
import { parseLedger } from "./parse-ledger.ts";
import { tabs } from "./schema.ts";
import { readTable, type Cell } from "./table.ts";

type Append = { appendCells: { sheetId: number; rows: { values: { userEnteredValue?: Record<string, Cell> }[] }[] } };
const day = 46_383; // 2026-12-27
const names = (tab: { columns: readonly { name: string }[] }) => tab.columns.map(({ name }) => name);
const accountRows: Cell[][] = [names(tabs.accounts), ["M-Banking", "bank", 3_000_000, day, true], ["Cash", "tunai", 0, day, true]];
const categoryRows: Cell[][] = [names(tabs.categories), ["Makan", "keluar", ""]];
const id = "00000000-0000-4000-8000-000000000001";
const base = { id, date: "2026-12-27", time: "12:40" };
const withdrawal: Entry = { ...base, kind: "withdrawal", amount: 500_000, from: "M-Banking", to: "Cash", fee: 6_500 };
const lunch: Entry = { ...base, kind: "expense", amount: 25_000, category: "Makan", method: "QRIS", from: "M-Banking", note: "=1+1" };

/** Menulis seperti Google, lalu membacanya lagi seperti app. */
function roundTrip(entry: Entry, columns: string[], newCategory: Parameters<typeof entryRequests>[2] = null) {
  const rows: Record<number, Cell[][]> = { [tabs.transactions.sheetId]: [columns], [tabs.categories.sheetId]: [...categoryRows] };
  const tables = { transactions: readTable(rows[tabs.transactions.sheetId]), accounts: readTable(accountRows), categories: readTable(rows[tabs.categories.sheetId]), bills: readTable(), meta: readTable([["kunci", "nilai"]]) };
  const requests = entryRequests(tables, entryTransactions(entry), newCategory) as Append[];
  for (const { appendCells } of requests) {
    rows[appendCells.sheetId]!.push(...appendCells.rows.map(({ values }) => values.map(({ userEnteredValue }) => (userEnteredValue ? Object.values(userEnteredValue)[0]! : ""))));
  }
  const parsed = parseLedger({ transactions: readTable(rows[tabs.transactions.sheetId]), accounts: tables.accounts, categories: readTable(rows[tabs.categories.sheetId]), bills: readTable(), meta: readTable([["kunci", "nilai"]]) }, "2026-12-27", () => "baru");
  return { requests, ...parsed };
}

test("yang ditulis app terbaca lagi sama persis, juga kalau kolom Sheet digeser", () => {
  for (const columns of [names(tabs.transactions), ["warna", ...names(tabs.transactions)].reverse()]) {
    const { ledger, fixes } = roundTrip(withdrawal, columns, { name: "Biaya admin", direction: "out" });
    assert.deepEqual([ledger.issues, fixes], [[], []]);
    assert.equal(sameTransactions(ledger.transactions, entryTransactions(withdrawal)), true);
    assert.deepEqual(ledger.categories.at(-1), { name: "Biaya admin", direction: "out" });
  }
});

test("catatan berawalan sama dengan ditulis sebagai teks", () => {
  const { requests, ledger } = roundTrip(lunch, names(tabs.transactions));
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0]!.appendCells.rows[0]!.values[12], { userEnteredValue: { stringValue: "=1+1" } });
  assert.equal(ledger.transactions[0]!.note, "=1+1");
});

test("gaji susulan ditulis FALSE supaya tidak terbaca memulai periode", () => {
  for (const startsPeriod of [true, false]) {
    const salary: Entry = { ...base, kind: "salary", amount: 5_000_000, to: "M-Banking", note: null, startsPeriod, nextPayday: null };
    const { requests, ledger } = roundTrip(salary, names(tabs.transactions), { name: "Gaji", direction: "in" });
    assert.deepEqual(requests.at(-1)!.appendCells.rows[0]!.values[11], { userEnteredValue: { boolValue: startsPeriod } });
    assert.equal(ledger.transactions[0]!.startsPeriod, startsPeriod);
  }
});
