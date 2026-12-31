import assert from "node:assert/strict";
import { test } from "node:test";
import { accountsFor, canWithdraw, expenseCategories, incomeCategories, lastChoice, lastIncomeAccount, methodsFor } from "./entry-choices.ts";
import type { Account, Category, Transaction } from "./ledger.ts";

const account = (name: string, type: Account["type"]): Account => ({ name, type, openingBalance: 0, openingDate: "2026-12-01", counted: true });
const accounts = [account("M-Banking", "bank"), account("Cash", "cash")];
const categories: Category[] = ["Biaya admin", "Makan", "Transport", "Belanja", "Kos", "Tidak tercatat"].map((name) => ({ name, direction: "out" }));
const expense = (category: string, method: string | null, date: string, from = "Cash"): Transaction => ({
  id: null, date, time: null, kind: "expense", amount: 1, from, to: null, category, method, link: null, group: null, startsPeriod: false, note: null,
});

test("kategori tersering di depan, sisanya mengikuti Sheet, dan yang otomatis di belakang", () => {
  const transactions = [expense("Kos", "Cash", "2026-12-01"), expense("Belanja", "Cash", "2026-12-01"), expense("Belanja", "Cash", "2026-12-02"), ...Array(5).fill(expense("Biaya admin", null, "2026-12-03"))];
  assert.deepEqual(expenseCategories({ categories: [...categories, { name: "Jualan", direction: "in" }], transactions }), ["Belanja", "Kos", "Makan", "Transport", "Biaya admin", "Tidak tercatat"]);
});

test("cara bayar hanya yang akunnya ada", () => {
  assert.deepEqual(methodsFor(accounts), ["Cash", "QRIS", "Debit"]);
  assert.deepEqual(methodsFor([...accounts, account("GoPay", "ewallet"), account("Paylater", "debt")]), ["Cash", "QRIS", "Debit", "E-wallet"]);
  assert.deepEqual(accountsFor("QRIS", [...accounts, account("Bank 2", "bank")]), ["M-Banking", "Bank 2"]);
});

test("pilihan awal mengikuti belanja terakhir", () => {
  const two = [...accounts, account("Bank 2", "bank")];
  assert.deepEqual(lastChoice({ accounts: two, transactions: [] }), { method: "Cash", from: "Cash" });
  const transactions = [expense("Makan", "QRIS", "2026-12-05", "Bank 2"), expense("Makan", "Cash", "2026-12-04"), expense("Makan", "Paylater", "2026-12-06", "Paylater")];
  assert.deepEqual(lastChoice({ accounts: two, transactions }), { method: "QRIS", from: "Bank 2" });
  assert.deepEqual(lastChoice({ accounts, transactions }), { method: "QRIS", from: "M-Banking" });
  assert.equal(lastChoice({ accounts: [], transactions }), null);
});

test("tarik tunai butuh akun bank atau e-wallet, dan akun tunai", () => {
  assert.equal(canWithdraw(accounts), true);
  assert.equal(canWithdraw([accounts[0]!]), false);
  assert.equal(canWithdraw([accounts[1]!]), false);
});

test("asal uang masuk: Gaji di depan, Bonus ada walaupun belum ada di Sheet, dan yang otomatis di belakang", () => {
  const names = (list: string[], transactions: Transaction[] = []) => incomeCategories({ categories: list.map((name) => ({ name, direction: "in" })), transactions });
  assert.deepEqual(names(["Tidak tercatat", "Gaji", "Jualan"]), ["Gaji", "Bonus", "Jualan", "Tidak tercatat"]);
  const sale: Transaction = { ...expense("Jualan", null, "2026-12-01"), kind: "income", from: null, to: "Cash" };
  assert.deepEqual(names(["Gaji", "Bonus", "Jualan"], [sale]), ["Gaji", "Jualan", "Bonus", "Tidak tercatat"]);
  assert.equal(lastIncomeAccount({ accounts, transactions: [sale] }), "Cash");
  assert.equal(lastIncomeAccount({ accounts, transactions: [] }), "M-Banking");
});
