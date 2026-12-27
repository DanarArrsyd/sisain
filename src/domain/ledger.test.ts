import assert from "node:assert/strict";
import { test } from "node:test";
import { availableMoney, balances, newestFirst, spentOn, type Account, type Transaction } from "./ledger.ts";

const account = (name: string, type: Account["type"], openingBalance = 0, counted = true): Account => ({
  name, type, openingBalance, openingDate: "2026-12-01", counted,
});
const accounts = [account("M-Banking", "bank", 3_000_000), account("Cash", "cash"), account("Paylater", "debt")];
const base = { id: "x", date: "2026-12-27", time: null, from: null, to: null, category: null, method: null, link: null, group: null, startsPeriod: false, note: null };
const expense = (amount: number, from: string, category = "Makan", rest = {}): Transaction => ({ ...base, kind: "expense", amount, from, category, ...rest });
const transfer = (amount: number, from: string, to: string): Transaction => ({ ...base, kind: "transfer", amount, from, to });

test("angka uji berurutan di docs/RULES.md, baris 1 sampai 3", () => {
  const events = [transfer(500_000, "M-Banking", "Cash"), expense(25_000, "Cash"), expense(40_000, "M-Banking")];
  const expected = [[2_500_000, 500_000, 0], [2_500_000, 475_000, 25_000], [2_460_000, 475_000, 65_000]];
  events.forEach((_, index) => {
    const done = events.slice(0, index + 1);
    const result = balances(accounts, done);
    assert.deepEqual([result.get("M-Banking"), result.get("Cash"), spentOn(done, "2026-12-27")], expected[index]);
  });
  assert.equal(availableMoney(accounts, events), 2_935_000);
});

test("pemeriksaan: jumlah saldo = saldo awal + masuk - keluar bersih", () => {
  const events: Transaction[] = [
    transfer(500_000, "M-Banking", "Cash"),
    expense(600_000, "Paylater", "Belanja"),
    { ...base, kind: "income", amount: 150_000, to: "M-Banking", category: "Jualan" },
    { ...base, kind: "refund", amount: 100_000, to: "Paylater", category: "Belanja" },
    { ...base, kind: "setAside", amount: 500_000, from: "M-Banking" },
    { ...base, kind: "release", amount: 200_000, to: "M-Banking" },
  ];
  const total = [...balances(accounts, events).values()].reduce((sum, value) => sum + value, 0);
  assert.equal(total, 3_000_000 + 150_000 - (600_000 - 100_000));
  assert.equal(balances(accounts, events).get("Paylater"), -500_000);
});

test("uang yang ada hanya akun likuid, termasuk yang tidak ikut dihitung", () => {
  const all = [...accounts, account("GoPay", "ewallet", 250_000, false), account("Piutang", "receivable", 900_000)];
  assert.equal(availableMoney(all, []), 3_250_000);
});

test("belanja hari ini tidak memuat pindah, masuk, dan hari lain", () => {
  const events = [expense(40_000, "Cash"), expense(25_000, "Cash", "Transport"), expense(9_000, "Cash", "Makan", { date: "2026-12-26" }), transfer(1, "M-Banking", "Cash")];
  assert.equal(spentOn(events, "2026-12-27"), 65_000);
  assert.equal(spentOn(events, "2026-12-27", "Makan"), 40_000);
});

test("terbaru di atas, dan yang tanpa jam di paling bawah harinya", () => {
  const at = (id: string, date: string, time: string | null) => expense(1, "Cash", "Makan", { id, date, time });
  const sorted = newestFirst([at("a", "2026-12-27", null), at("b", "2026-12-26", "23:00"), at("c", "2026-12-27", "08:10"), at("d", "2026-12-27", "17:35")]);
  assert.deepEqual(sorted.map(({ id }) => id), ["d", "c", "a", "b"]);
  const sameMinute = newestFirst([at("lama", "2026-12-27", "12:00"), at("baru", "2026-12-27", "12:00")]);
  assert.deepEqual(sameMinute.map(({ id }) => id), ["baru", "lama"]);
});
