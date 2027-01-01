import assert from "node:assert/strict";
import { test } from "node:test";
import type { Account, Bill, Ledger, Transaction } from "./ledger.ts";
import { safeToSpend, speeches } from "./safe-to-spend.ts";

const today = "2026-12-27";
const account = (name: string, type: Account["type"], openingBalance: number, counted = true): Account => ({ name, type, openingBalance, openingDate: "2026-12-01", counted });
const expense = (amount: number, from: string, rest: Partial<Transaction> = {}): Transaction => ({ id: "x", date: today, time: null, kind: "expense", amount, from, to: null, category: "Makan", method: null, link: null, group: null, startsPeriod: false, note: null, ...rest });
const bill = (id: string, amount: number, dueDate: string, rest: Partial<Bill> = {}): Bill => ({ id, name: id, amount, category: "Tagihan", dueDate, day: Number(dueDate.slice(8)), recurring: false, active: true, ...rest });
const ledgerOf = (rest: Partial<Ledger> = {}): Ledger => ({ accounts: [account("M-Banking", "bank", 1_000_000)], categories: [], transactions: [], bills: [], issues: [], nextPayday: "2027-01-10", ...rest });
const result = (ledger: Ledger, day = today) => {
  const { free, safe } = safeToSpend(ledger, day)!;
  return free < 0 ? `Kurang ${-free}` : safe < 0 ? `Lewat ${-safe}` : `Aman ${safe}`;
};

test("tabel Aman dipakai di docs/RULES.md, tanpa jatah Rencana", () => {
  // Jatah Rencana baru ada di tahap 4, jadi jumlahnya digabung ke kewajiban.
  const row = (money: number, due: number, payday: string, spent: number) =>
    result(ledgerOf({ accounts: [account("M-Banking", "bank", money + spent)], transactions: spent ? [expense(spent, "M-Banking")] : [], bills: [bill("a", due, "2027-01-01")].map((item) => ({ ...item, dueDate: today })), nextPayday: payday }));
  assert.equal(row(4_000_000, 1_900_000, "2027-01-10", 0), "Aman 150000");
  assert.equal(row(3_960_000, 1_900_000, "2027-01-10", 40_000), "Aman 110000");
  assert.equal(row(1_000_000, 1_200_000, "2027-01-01", 0), "Kurang 200000");
});

test("angka uji berurutan Aman dipakai di docs/RULES.md", () => {
  let ledger = ledgerOf({
    accounts: [account("M-Banking", "bank", 2_500_000), account("Cash", "cash", 500_000)],
    transactions: [expense(25_000, "Cash"), expense(40_000, "M-Banking")],
  });
  const step = (changes: Partial<Ledger>, free: number, expected: string) => {
    ledger = { ...ledger, ...changes };
    assert.deepEqual([safeToSpend(ledger, today)!.free, result(ledger)], [free, expected]);
  };
  const spend = (row: Transaction) => ({ transactions: [...ledger.transactions, row] });
  step({}, 2_935_000, "Aman 149285");
  step({ bills: [bill("internet", 150_000, "2027-01-08")] }, 2_785_000, "Aman 138571");
  step({ accounts: [...ledger.accounts, account("GoPay", "ewallet", 500_000, false)] }, 2_785_000, "Aman 138571");
  step(spend(expense(20_000, "GoPay")), 2_785_000, "Aman 138571");
  step(spend(expense(150_000, "Cash")), 2_635_000, "Lewat 11429");
  step(spend(expense(150_000, "M-Banking", { link: "tagihan:internet:2027-01" })), 2_635_000, "Lewat 11429");
  step({ nextPayday: "2026-12-28" }, 2_635_000, "Aman 2635000");
  step({ bills: [...ledger.bills, bill("kos", 3_000_000, today)] }, -365_000, "Kurang 365000");
});

test("tagihan hari ini tetap dipotong saat gajian tiba atau sudah lewat", () => {
  for (const nextPayday of ["2027-01-10", "2027-01-12"]) {
    assert.equal(result(ledgerOf({ nextPayday, bills: [bill("a", 300_000, "2027-01-12"), bill("b", 50_000, "2027-01-13")] }), "2027-01-12"), "Aman 700000");
  }
});

test("rincian: akun yang dihitung, jumlah tagihan, dan hari ke gajian", () => {
  const accounts = [account("M-Banking", "bank", 900_000), account("Cash", "cash", 100_000), account("Tabungan", "bank", 9_000_000, false), account("Paylater", "debt", -500_000)];
  const view = safeToSpend(ledgerOf({ accounts, bills: [bill("a", 700_000, "2026-12-20"), bill("b", 500_000, "2026-12-30")], nextPayday: "2027-01-01" }), today)!;
  assert.deepEqual([view.money, view.accounts, view.due, view.dueCount, view.daysLeft], [1_000_000, ["M-Banking", "Cash"], 1_200_000, 2, 5]);
  assert.equal(safeToSpend(ledgerOf({ nextPayday: null }), today), null);
  assert.equal(safeToSpend(ledgerOf({ nextPayday: "2026-12-25" }), today)!.daysLeft, -2);
});

test("belanja kemarin dan pindah tidak dihitung sebagai belanja hari ini", () => {
  const transactions = [expense(50_000, "M-Banking", { date: "2026-12-26" }), expense(10_000, "M-Banking", { link: "cicilan:1" }), expense(5_000, "M-Banking", { link: "orang:1" })];
  assert.equal(safeToSpend(ledgerOf({ transactions }), today)!.spent, 5_000);
});

test("ucapan mengikuti keadaan, dan tidak mengarang", () => {
  const plenty = speeches(ledgerOf({ bills: [bill("Cicilan sepatu", 210_000, "2027-01-05")] }), today, 0);
  assert.equal(plenty[0], "Masih aman. Jajan dikit boleh.");
  assert.deepEqual([...plenty].sort(), ["14 hari lagi gajian. Kuat, yuk.", "Belum jajan hari ini. Rekor?", "Cicilan sepatu 9 hari lagi. Udah disisain, tenang.", "Kopi 25 ribu? Masih masuk.", "Masih aman. Jajan dikit boleh."]);
  // Jatah (1.000.000 + 0) / 14 = 71.428, terpakai 60.000.
  const little = speeches(ledgerOf({ accounts: [account("M-Banking", "bank", 1_000_000)], transactions: [expense(60_000, "M-Banking")] }), today, 0);
  assert.equal(little[0], "Tinggal dikit. Pelan-pelan, ya.");
  assert.ok(little.includes("Makan hari ini 60 ribu. Kenyang?"));
  assert.ok(!little.some((text) => /Kopi|Belum jajan/.test(text)));
  const middle = speeches(ledgerOf({ transactions: [expense(40_000, "M-Banking")] }), today, 0);
  assert.equal(middle[0], "Makan hari ini 40 ribu. Kenyang?");
});

test("ucapan gajian, tagihan panjang, dan urutan yang berganti", () => {
  const salary: Transaction = { ...expense(5_000_000, "M-Banking"), kind: "income", from: null, to: "M-Banking", category: "Gaji", startsPeriod: true };
  assert.equal(speeches(ledgerOf({ transactions: [salary] }), today, 0)[0], "Gajian! Sisain dulu, baru jajan.");
  assert.ok(speeches(ledgerOf({ nextPayday: "2026-12-28" }), today, 0).includes("Besok gajian. Akhirnya."));
  assert.ok(!speeches(ledgerOf({ nextPayday: "2026-12-29" }), today, 0).some((text) => /gajian/.test(text)));
  const long = speeches(ledgerOf({ bills: [bill("Iuran keamanan dan kebersihan lingkungan", 10_000, "2027-01-05")] }), today, 0);
  assert.ok(long.every((text) => text.length <= 50 && !/Iuran/.test(text)));
  const late = speeches(ledgerOf({ bills: [bill("Internet", 10_000, "2026-12-20")] }), today, 0);
  assert.ok(!late.some((text) => /Internet/.test(text)));
  const ledger = ledgerOf();
  assert.notDeepEqual(speeches(ledger, today, 0), speeches(ledger, today, 0.5));
  for (const seed of [0, 0.3, 0.99]) assert.equal(new Set(speeches(ledger, today, seed)).size, speeches(ledger, today, seed).length);
  // Tanpa perkiraan gajian, hanya ucapan yang datanya ada.
  assert.deepEqual(speeches(ledgerOf({ nextPayday: null }), today, 0), ["Belum jajan hari ini. Rekor?"]);
});
