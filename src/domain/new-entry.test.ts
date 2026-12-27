import assert from "node:assert/strict";
import { test } from "node:test";
import { balances, spentOn, type Account, type Category, type Transaction } from "./ledger.ts";
import { checkEntry, sameTransactions, type Entry } from "./new-entry.ts";

const account = (name: string, type: Account["type"], openingBalance = 0, openingDate = "2026-12-01"): Account => ({ name, type, openingBalance, openingDate, counted: true });
const accounts = [account("M-Banking", "bank", 3_000_000), account("Cash", "cash"), account("Paylater", "debt")];
const categories: Category[] = [{ name: "Makan", direction: "out" }, { name: "Biaya admin", direction: "out" }, { name: "Jualan", direction: "in" }];
const context = { today: "2026-12-27", accounts, categories };
const id = (digit: number) => `00000000-0000-4000-8000-00000000000${digit}`;
const withdrawal: Entry = { kind: "withdrawal", id: id(1), date: "2026-12-27", time: "09:00", amount: 500_000, from: "M-Banking", to: "Cash", fee: 0 };
const lunch: Entry = { kind: "expense", id: id(2), date: "2026-12-27", time: "12:00", amount: 25_000, category: "Makan", method: "Cash", from: "Cash", note: null };
const qris: Entry = { ...lunch, id: id(3), time: "12:40", amount: 40_000, method: "QRIS", from: "M-Banking" };

function accept(entry: unknown, overrides = {}) {
  const result = checkEntry(entry, { ...context, ...overrides });
  assert.ok(result.ok, JSON.stringify(result));
  return result;
}
const field = (entry: unknown) => {
  const result = checkEntry(entry, context);
  return result.ok ? null : result.field;
};

test("angka uji berurutan di docs/RULES.md, baris 1 sampai 3, dicatat lewat app", () => {
  const expected = [[2_500_000, 500_000, 0], [2_500_000, 475_000, 25_000], [2_460_000, 475_000, 65_000]];
  const done: Transaction[] = [];
  [withdrawal, lunch, qris].forEach((entry, index) => {
    done.push(...accept(entry).transactions);
    const result = balances(accounts, done);
    assert.deepEqual([result.get("M-Banking"), result.get("Cash"), spentOn(done, "2026-12-27")], expected[index]);
  });
});

test("biaya admin menjadi pengeluaran di grup yang sama, dan tarik tunainya bukan", () => {
  const { transactions, newCategory } = accept({ ...withdrawal, fee: 6_500 });
  assert.equal(newCategory, null);
  assert.deepEqual(transactions.map(({ kind, amount, category, group }) => [kind, amount, category, group]), [
    ["transfer", 500_000, null, id(1)],
    ["expense", 6_500, "Biaya admin", id(1)],
  ]);
  assert.equal(new Set(transactions.map((entry) => entry.id)).size, 2);
  const result = balances(accounts, transactions);
  assert.deepEqual([result.get("M-Banking"), result.get("Cash"), spentOn(transactions, "2026-12-27")], [2_493_500, 500_000, 6_500]);
  assert.equal(accept(withdrawal).transactions[0]!.group, null);
});

test("kategori Biaya admin diminta dibuat hanya kalau ada biaya dan belum ada", () => {
  const old = { categories: [categories[0]!] };
  assert.deepEqual(accept({ ...withdrawal, fee: 6_500 }, old).newCategory, { name: "Biaya admin", direction: "out" });
  assert.equal(accept(withdrawal, old).newCategory, null);
});

test("belanja melebihi saldo diterima dan saldonya negatif", () => {
  assert.equal(balances(accounts, accept({ ...lunch, amount: 30_000 }).transactions).get("Cash"), -30_000);
});

test("isian yang salah menyebut kolomnya", () => {
  for (const amount of [0, -1, 1.5, "25000", null, 1_000_000_000_000, NaN]) assert.equal(field({ ...lunch, amount }), "amount", String(amount));
  for (const category of [null, "", "Mkan", "Jualan"]) assert.equal(field({ ...lunch, category }), "category", String(category));
  for (const change of [{ from: "Paylater" }, { from: "M-Banking" }, { from: null }, { method: "Paylater" }, { method: "Transfer" }]) assert.equal(field({ ...lunch, ...change }), "from", JSON.stringify(change));
  for (const change of [{ date: "2026-12-28" }, { date: "2026-11-30" }, { date: "2026-12-05zz" }, { date: null }, { date: "2026-12-32" }, { time: "25:00" }, { time: null }]) assert.equal(field({ ...lunch, ...change }), "date", JSON.stringify(change));
  assert.equal(field({ ...lunch, note: "a".repeat(201) }), "note");
  for (const fee of [-1, 0.5, null, "0"]) assert.equal(field({ ...withdrawal, fee }), "fee", String(fee));
  for (const change of [{ from: "Cash" }, { from: "Paylater" }, { to: "M-Banking" }]) assert.equal(field({ ...withdrawal, ...change }), "from", JSON.stringify(change));
});

test("bentuk yang tidak dikenal ditolak", () => {
  for (const entry of [null, "x", [], {}, { ...lunch, kind: "income" }, { ...lunch, id: "1" }, { ...lunch, id: `${id(1)}-biaya` }]) assert.equal(field(entry), "entry", JSON.stringify(entry));
});

test("catatan dirapikan, dan kolom tambahan tidak ikut", () => {
  const [transaction] = accept({ ...lunch, note: "  makan\n siang ", startsPeriod: true, link: "rencana:1" }).transactions;
  assert.deepEqual([transaction!.note, transaction!.startsPeriod, transaction!.link], ["makan siang", false, null]);
  assert.equal(accept({ ...lunch, note: "  " }).transactions[0]!.note, null);
});

test("kiriman ulang dikenali sama hanya kalau semua barisnya sama", () => {
  const { transactions } = accept({ ...withdrawal, fee: 6_500 });
  assert.equal(sameTransactions(structuredClone(transactions).reverse(), transactions), true);
  assert.equal(sameTransactions(transactions.slice(0, 1), transactions), false);
  assert.equal(sameTransactions(transactions, accept({ ...withdrawal, fee: 7_000 }).transactions), false);
});
