import assert from "node:assert/strict";
import { test } from "node:test";
import { addedBill, billLink, billsNow, checkNewBill, checkBillEdit, dueLabel, editedBill, isPaid, parseBillLink, type NewBill } from "./bills.ts";
import { canDelete, draftOf } from "./edit-entry.ts";
import { balances, spentOn, type Account, type Bill, type Ledger, type Transaction } from "./ledger.ts";
import { checkEntry, type Entry } from "./new-entry.ts";

const today = "2026-12-27";
const uuid = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const accounts: Account[] = [
  { name: "M-Banking", type: "bank", openingBalance: 2_460_000, openingDate: "2026-12-01", counted: true },
  { name: "Cash", type: "cash", openingBalance: 475_000, openingDate: "2026-12-01", counted: true },
];
const categories = [{ name: "Tagihan", direction: "out" }, { name: "Kos", direction: "out" }, { name: "Gaji", direction: "in" }] as const;
const empty: Ledger = { accounts, categories: [...categories], transactions: [], bills: [], issues: [], nextPayday: "2027-01-10" };
const typed = (changes: Partial<NewBill> = {}): NewBill => ({ id: uuid(1), name: "Internet", amount: 150_000, category: "Tagihan", recurring: true, day: 8, dueDate: null, ...changes });
const added = (changes: Partial<NewBill>, day = today): Bill => {
  const result = checkNewBill(typed(changes), { today: day, categories });
  assert.ok(result.ok, JSON.stringify(result));
  return result.bill;
};
const pay = (bill: string, month: string, changes: Partial<Entry> = {}): Entry => ({ kind: "bill", id: uuid(9), date: today, time: "12:00", amount: 150_000, bill, month, from: "M-Banking", ...changes }) as Entry;
const paid = (ledger: Ledger, entry: Entry): Transaction[] => {
  const result = checkEntry(entry, { today, ...ledger });
  assert.ok(result.ok, JSON.stringify(result));
  return result.transactions;
};

test("angka uji tagihan di docs/RULES.md", () => {
  let ledger = empty;
  const state = () => {
    const all = balances(ledger.accounts, ledger.transactions);
    return [all.get("M-Banking"), all.get("Cash"), 65_000 + spentOn(ledger.transactions, today), billsNow(ledger, today).total];
  };
  const add = (changes: Partial<NewBill>) => (ledger = { ...ledger, bills: [...ledger.bills, added(changes)] });
  add({});
  assert.deepEqual(state(), [2_460_000, 475_000, 65_000, 150_000]);
  add({ id: uuid(2), name: "Kuota HP", amount: 65_000, day: 9 });
  assert.deepEqual(state(), [2_460_000, 475_000, 65_000, 215_000]);
  add({ id: uuid(3), name: "Kos", amount: 800_000, day: 10, category: "Kos" });
  assert.deepEqual(state(), [2_460_000, 475_000, 65_000, 215_000]);
  const internet = paid(ledger, pay(uuid(1), "2027-01", { amount: 155_000 }));
  ledger = { ...ledger, transactions: internet };
  assert.deepEqual(state(), [2_305_000, 475_000, 220_000, 65_000]);
  ledger = { ...ledger, transactions: [...internet, ...paid(ledger, pay(uuid(2), "2027-01", { id: uuid(8), amount: 65_000, from: "Cash" }))] };
  assert.deepEqual(state(), [2_305_000, 410_000, 285_000, 0]);
  assert.deepEqual(billsNow(ledger, today).settled.map(({ bill, amount }) => [bill.name, amount]), [["Kuota HP", 65_000], ["Internet", 155_000]]);
  assert.deepEqual(billsNow(ledger, today).later.map(({ bill, date }) => [bill.name, date]), [["Kos", "2027-01-10"]]);
  ledger = { ...ledger, transactions: ledger.transactions.slice(1) };
  assert.deepEqual(state(), [2_460_000, 410_000, 130_000, 150_000]);
});

test("jatuh tempo sesuai tabel di docs/RULES.md", () => {
  const table: [string, number, string[]][] = [
    ["2027-02-05", 31, ["2027-02-28", "2027-03-31", "2027-04-30"]],
    ["2027-01-08", 8, ["2027-01-08", "2027-02-08"]],
    ["2027-01-09", 8, ["2027-02-08", "2027-03-08"]],
  ];
  for (const [created, day, expected] of table) {
    const ledger = { ...empty, bills: [added({ day }, created)], nextPayday: "2028-01-01" };
    assert.deepEqual(billsNow(ledger, created).upcoming.slice(0, expected.length).map(({ date }) => date), expected);
  }
});

test("bulan yang terlewat ditagih sendiri-sendiri, dan yang lewat tetap dihitung", () => {
  const ledger = { ...empty, bills: [added({})], nextPayday: "2027-02-28" };
  const now = billsNow(ledger, "2027-02-10");
  assert.deepEqual([now.overdue.map(({ date }) => date), now.upcoming, now.total], [["2027-01-08", "2027-02-08"], [], 300_000]);
  // Perkiraan gajian yang sudah lewat tidak menyembunyikan tagihan yang lewat.
  assert.equal(billsNow({ ...ledger, nextPayday: "2027-01-05" }, "2027-02-10").total, 300_000);
  // Hari ini belum lewat.
  assert.deepEqual(billsNow(ledger, "2027-01-08").overdue, []);
});

test("tanpa perkiraan gajian, batasnya akhir bulan ini", () => {
  const ledger = { ...empty, nextPayday: null, bills: [added({ day: 31 }), added({ id: uuid(2), day: 8 })] };
  const now = billsNow(ledger, today);
  assert.deepEqual([now.upcoming.map(({ date }) => date), now.later.map(({ date }) => date)], [["2026-12-31"], ["2027-01-08"]]);
});

test("yang jatuh sebelum saldo awal tidak ditagih, dan tagihan berhenti tidak muncul", () => {
  const old: Bill = { ...added({}), dueDate: "2025-01-08" };
  assert.deepEqual(billsNow({ ...empty, bills: [old] }, today).overdue.map(({ date }) => date), ["2026-12-08"]);
  const stopped = billsNow({ ...empty, bills: [{ ...old, active: false }] }, today);
  assert.deepEqual([stopped.total, stopped.later], [0, []]);
});

test("tagihan sekali bayar lunas dengan satu pembayaran di bulan mana pun", () => {
  const bill = added({ recurring: false, day: null, dueDate: "2027-01-05" });
  const transactions = paid({ ...empty, bills: [bill] }, pay(uuid(1), "2027-01"));
  assert.equal(isPaid({ ...bill, dueDate: "2027-02-05" }, "2027-02", transactions), true);
  const now = billsNow({ ...empty, bills: [bill], transactions }, today);
  assert.deepEqual([now.total, now.later, now.settled.length], [0, [], 1]);
});

test("pembayaran mengikuti isi tagihan, bisa dihapus, dan tidak bisa diubah", () => {
  const ledger = { ...empty, bills: [added({ category: "Kos" })] };
  const [row, ...others] = paid(ledger, pay(uuid(1), "2027-01"));
  assert.deepEqual([row!.kind, row!.category, row!.note, row!.link, others.length], ["expense", "Kos", "Internet", `tagihan:${uuid(1)}:2027-01`, 0]);
  assert.equal(canDelete([row!]), true);
  assert.equal(canDelete([{ ...row!, link: "cicilan:1" }]), false);
  assert.equal(draftOf([row!], accounts), null);
  const field = (changes: object) => {
    const result = checkEntry({ ...pay(uuid(1), "2027-01"), ...changes }, { today, ...ledger });
    return result.ok ? null : result.field;
  };
  assert.deepEqual([field({ bill: uuid(5) }), field({ month: "2026-12" }), field({ month: "2027-13" }), field({ month: 1 }), field({ from: "GoPay" }), field({ amount: 0 })], ["entry", "entry", "entry", "entry", "from", "amount"]);
});

test("keterangan jatuh tempo", () => {
  const labels = ["2026-12-25", "2026-12-27", "2026-12-28", "2027-01-05"].map((date) => dueLabel(date, today));
  assert.deepEqual(labels, ["Lewat 2 hari", "27 Des, hari ini", "28 Des, besok", "5 Jan, 9 hari lagi"]);
});

test("kategori Tagihan yang belum ada dibuat bersama pembayarannya", () => {
  const ledger = { ...empty, bills: [added({})] };
  const result = checkEntry(pay(uuid(1), "2027-01"), { today, ...ledger, categories: [] });
  assert.deepEqual(result.ok && result.newCategory, { name: "Tagihan", direction: "out" });
});

test("kaitan dibaca dari belakang, karena ID yang diketik boleh memuat titik dua", () => {
  assert.deepEqual(parseBillLink(billLink("a:b", "2027-01")), { id: "a:b", month: "2027-01" });
  for (const link of [null, "tagihan:1", "cicilan:1:2027-01", "tagihan:1:2027"]) assert.equal(parseBillLink(link), null);
});

test("isian tagihan yang salah menyebut kolomnya", () => {
  const field = (changes: object) => {
    const result = checkNewBill({ ...typed(), ...changes }, { today, categories });
    return result.ok ? null : result.field;
  };
  assert.equal(field({}), null);
  assert.equal(field({ id: "x" }), "bill");
  assert.equal(field({ amount: 0 }), "amount");
  assert.equal(field({ amount: 1.5 }), "amount");
  assert.equal(field({ name: "  " }), "name");
  assert.equal(field({ category: "Gaji" }), "category");
  assert.equal(field({ day: 0 }), "day");
  assert.equal(field({ day: 32 }), "day");
  assert.equal(field({ day: "8" }), "day");
  assert.equal(field({ recurring: "ya" }), "bill");
  assert.equal(field({ recurring: false, dueDate: "2026-12-26" }), "dueDate");
  assert.equal(field({ recurring: false, dueDate: today }), null);
  assert.equal(checkNewBill(null, { today, categories }).ok, false);
});

test("mengubah tagihan mempertahankan bulan pertamanya, dan tanggal lama yang sudah lewat tetap boleh", () => {
  const bill = added({ day: 31 }, "2027-02-05");
  const draft = { name: "Internet", amount: 160_000, category: "Tagihan", day: 31, dueDate: null, active: true };
  assert.deepEqual(editedBill(bill, draft), { ...bill, amount: 160_000 });
  assert.equal(editedBill(bill, { ...draft, day: 8 }).dueDate, "2027-02-08");
  assert.equal(editedBill(editedBill(bill, { ...draft, day: 8 }), draft).dueDate, "2027-02-28");
  const once = addedBill(typed({ recurring: false, day: null, dueDate: "2026-12-28" }), today);
  const check = (dueDate: string) => checkBillEdit(once, { ...draft, day: null, dueDate }, { today: "2027-01-05", categories }).ok;
  assert.deepEqual([check("2026-12-28"), check("2026-12-29"), check("2027-01-05")], [true, false, true]);
});
