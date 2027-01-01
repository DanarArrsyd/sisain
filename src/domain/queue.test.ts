import assert from "node:assert/strict";
import { test } from "node:test";
import { availableMoney, balances, type Account, type Ledger } from "./ledger.ts";
import { entryTransactions, type Entry } from "./new-entry.ts";
import { describeEntry, refusal, withQueue, type QueuedEntry } from "./queue.ts";

const account = (name: string, type: Account["type"], openingBalance = 0): Account => ({ name, type, openingBalance, openingDate: "2026-12-01", counted: true });
const empty: Ledger = { accounts: [account("M-Banking", "bank", 3_000_000), account("Cash", "cash")], categories: [], transactions: [], bills: [], issues: [], nextPayday: null };
const id = (digit: number) => `00000000-0000-4000-8000-00000000000${digit}`;
const withdrawal: Entry = { kind: "withdrawal", id: id(1), date: "2026-12-27", time: "09:00", amount: 500_000, from: "M-Banking", to: "Cash", fee: 6_500 };
const lunch: Entry = { kind: "expense", id: id(2), date: "2026-12-27", time: "12:00", amount: 25_000, category: "Makan", method: "Cash", from: "Cash", note: null };
const queued = (entry: Entry, problem?: string): QueuedEntry => ({ userId: "a", entry, queuedAt: 1, ...(problem && { problem }) });

test("catatan yang belum terkirim ikut dihitung dan ditandai", () => {
  const { ledger, pending } = withQueue(empty, [queued(withdrawal), queued(lunch)]);
  const result = balances(ledger.accounts, ledger.transactions);
  assert.deepEqual([result.get("M-Banking"), result.get("Cash")], [2_493_500, 475_000]);
  assert.deepEqual([...pending], [id(1), `${id(1)}-biaya`, id(2)]);
  assert.deepEqual(empty.transactions, []);
});

test("saldo sama sebelum dan sesudah terkirim, juga saat antreannya belum sempat dihapus", () => {
  const sent = { ...empty, transactions: entryTransactions(withdrawal) };
  const totals = [withQueue(empty, [queued(withdrawal)]), withQueue(sent, [queued(withdrawal)]), withQueue(sent, [])].map(({ ledger }) => availableMoney(ledger.accounts, ledger.transactions));
  assert.deepEqual(totals, [2_993_500, 2_993_500, 2_993_500]);
  assert.equal(withQueue(sent, [queued(withdrawal)]).pending.size, 0);
});

test("catatan yang ditolak tidak dihitung", () => {
  const { ledger, pending } = withQueue(empty, [queued(lunch, "Pilih kategori.")]);
  assert.deepEqual([ledger.transactions.length, pending.size], [0, 0]);
});

test("alasan penolakan menyebut nama yang tidak ditemukan", () => {
  assert.equal(refusal(lunch, "from", "x"), 'Akun "Cash" tidak ada atau tipenya berubah di tab Akun.');
  assert.equal(refusal(withdrawal, "from", "x"), 'Akun "M-Banking" atau "Cash" tidak ada atau tipenya berubah di tab Akun.');
  assert.equal(refusal(lunch, "category", "x"), 'Kategori "Makan" tidak ada di tab Kategori.');
  assert.equal(refusal(lunch, "date", "Tanggal belum terjadi."), "Tanggal belum terjadi.");
});

test("setiap jenis catatan yang bisa antre punya nama dan akun", () => {
  const sale: Entry = { kind: "income", id: id(3), date: "2026-12-27", time: "12:00", amount: 150_000, to: "M-Banking", category: "Jualan", note: null };
  const topUp: Entry = { kind: "transfer", id: id(4), date: "2026-12-27", time: "12:00", amount: 100_000, from: "M-Banking", to: "GoPay", fee: 0 };
  assert.deepEqual([lunch, withdrawal, sale, topUp].map(describeEntry), [
    { name: "Makan", place: "Cash" },
    { name: "Tarik tunai", place: "M-Banking ke Cash" },
    { name: "Jualan", place: "M-Banking" },
    { name: "Pindah", place: "M-Banking ke GoPay" },
  ]);
  assert.equal(refusal(sale, "to", "x"), 'Akun "M-Banking" tidak ada atau tipenya berubah di tab Akun.');
  assert.equal(refusal(topUp, "from", "x"), 'Akun "M-Banking" atau "GoPay" tidak ada atau tipenya berubah di tab Akun.');
});
