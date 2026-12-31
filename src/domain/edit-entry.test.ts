import assert from "node:assert/strict";
import { test } from "node:test";
import { balanceEffects, canDelete, checkEdit, differences, draftOf, editedRows, isEditRequest, type EditDraft } from "./edit-entry.ts";
import { history, everything, groupEvents } from "./history.ts";
import { balances, type Account, type Transaction } from "./ledger.ts";
import { entryTransactions, sameTransactions, type Entry } from "./new-entry.ts";

const account = (name: string, type: Account["type"], openingBalance = 0): Account => ({ name, type, openingBalance, openingDate: "2026-12-01", counted: true });
const accounts = [account("M-Banking", "bank", 3_000_000), account("Cash", "cash"), account("GoPay", "ewallet"), account("Paylater", "debt")];
const categories = [{ name: "Makan", direction: "out" }, { name: "Transport", direction: "out" }, { name: "Jualan", direction: "in" }, { name: "Gaji", direction: "in" }] as const;
const context = { today: "2026-12-27", accounts, categories };
const uuid = (digit: number) => `00000000-0000-4000-8000-00000000000${digit}`;
const base = { date: "2026-12-27", time: "12:40" };
const withdrawal: Entry = { ...base, id: uuid(1), kind: "withdrawal", amount: 500_000, from: "M-Banking", to: "Cash", fee: 0 };
const cashLunch: Entry = { ...base, id: uuid(2), kind: "expense", amount: 25_000, category: "Makan", method: "Cash", from: "Cash", note: null };
const lunch: Entry = { ...base, id: uuid(3), kind: "expense", amount: 40_000, category: "Makan", method: "QRIS", from: "M-Banking", note: "Makan siang" };
const typed = (rest: Partial<Transaction>): Transaction => ({ id: "ketikan", ...base, kind: "expense", amount: 1_000, from: null, to: null, category: null, method: null, link: null, group: null, startsPeriod: false, note: null, ...rest });
const change = (rows: Transaction[], changes: Partial<EditDraft>) => editedRows(rows, { ...draftOf(rows, accounts)!, ...changes } as EditDraft);

test("angka uji ubah dan hapus di docs/RULES.md", () => {
  let all = [withdrawal, cashLunch, lunch].flatMap(entryTransactions);
  const eventOf = (id: string) => groupEvents(all).find((rows) => rows.some((row) => row.id === id))!;
  const state = () => {
    const saldo = balances(accounts, all);
    const total = history({ accounts, transactions: all }, { ...everything, from: "2026-12-01", to: "2026-12-31" });
    return [saldo.get("M-Banking"), saldo.get("Cash"), total.out];
  };
  const replace = (id: string, changes: Partial<EditDraft> | null) => {
    const rows = eventOf(id);
    all = [...all.filter((row) => !rows.includes(row)), ...(changes ? change(rows, changes) : [])];
    return state();
  };
  assert.deepEqual(state(), [2_460_000, 475_000, 65_000]);
  assert.deepEqual(replace(uuid(3), { amount: 45_000 }), [2_455_000, 475_000, 70_000]);
  assert.deepEqual(replace(uuid(3), { method: "Cash", from: "Cash" } as Partial<EditDraft>), [2_500_000, 430_000, 70_000]);
  assert.deepEqual(replace(uuid(1), { fee: 6_500 } as Partial<EditDraft>), [2_493_500, 430_000, 76_500]);
  assert.deepEqual([...balanceEffects(eventOf(uuid(1)))], [["M-Banking", 506_500], ["Cash", -500_000]]);
  assert.deepEqual(replace(uuid(1), null), [3_000_000, -70_000, 70_000]);
});

test("isian yang tidak diubah menghasilkan baris yang sama persis", () => {
  const noTime = typed({ from: "Cash", category: "Makan", method: "Cash", time: null, note: "  spasi  ganda " });
  const income = typed({ kind: "income", to: "GoPay", category: "Jualan" });
  for (const rows of [entryTransactions(lunch), entryTransactions({ ...withdrawal, fee: 6_500 }), entryTransactions(withdrawal), [noTime], [income]]) {
    assert.equal(sameTransactions(change(rows, {}), rows), true);
    assert.equal(checkEdit(rows, draftOf(rows, accounts), context).ok, true);
  }
});

test("biaya bisa ditambah, diubah, dan dihapus tanpa mengganti ID", () => {
  const plain = entryTransactions(withdrawal);
  const withFee = change(plain, { fee: 6_500 } as Partial<EditDraft>);
  assert.equal(sameTransactions(withFee, entryTransactions({ ...withdrawal, fee: 6_500 })), true);
  assert.deepEqual(change(withFee, { fee: 0 } as Partial<EditDraft>), plain);
  const moved = change(withFee, { from: "GoPay", date: "2026-12-26", time: "08:00" } as Partial<EditDraft>);
  assert.deepEqual(moved.map(({ id, from, date, time }) => [id, from, date, time]), [[uuid(1), "GoPay", "2026-12-26", "08:00"], [`${uuid(1)}-biaya`, "GoPay", "2026-12-26", "08:00"]]);
});

test("yang tidak bisa diwakili form tidak bisa diubah, dan yang punya kaitan tidak bisa dihapus", () => {
  const transfer = typed({ kind: "transfer", from: "M-Banking", to: "Cash", group: "g" });
  const outside: Transaction[][] = [
    [typed({ kind: "income", to: "Cash", category: "Gaji" })],
    [typed({ kind: "refund", to: "Cash", category: "Makan" })],
    [typed({ kind: "setAside", from: "Cash" })],
    [typed({ from: "Paylater", category: "Makan" })],
    [typed({ from: "Cash", category: "Makan", link: "tagihan:1" })],
    [transfer, typed({ id: "lain", from: "M-Banking", category: "Makan", group: "g" })],
    [transfer, typed({ id: "lain", from: "Cash", category: "Biaya admin", group: "g" })],
    [typed({ id: null, from: "Cash", category: "Makan" })],
  ];
  assert.deepEqual(outside.map((rows) => draftOf(rows, accounts)), outside.map(() => null));
  assert.deepEqual(outside.map(canDelete), [true, true, true, true, false, true, true, false]);
});

test("belanja tanpa metode: cash dan e-wallet terisi dari akunnya, bank harus dipilih", () => {
  const method = (from: string) => (draftOf([typed({ from, category: "Makan" })], accounts) as { method: string }).method;
  assert.deepEqual([method("Cash"), method("GoPay"), method("M-Banking")], ["Cash", "E-wallet", ""]);
  const rows = [typed({ from: "M-Banking", category: "Makan" })];
  const checked = checkEdit(rows, draftOf(rows, accounts), context);
  assert.equal(checked.ok ? null : checked.field, "from");
});

test("isian yang salah atau berganti jenis ditolak", () => {
  const rows = entryTransactions(lunch);
  const draft = draftOf(rows, accounts)!;
  const field = (input: unknown) => {
    const result = checkEdit(rows, input, context);
    return result.ok ? null : result.field;
  };
  assert.equal(field({ ...draft, amount: 0 }), "amount");
  assert.equal(field({ ...draft, amount: 1.5 }), "amount");
  assert.equal(field({ ...draft, date: "2026-12-28" }), "date");
  assert.equal(field({ ...draft, date: "2026-11-30" }), "date");
  assert.equal(field({ ...draft, time: "25:00" }), "date");
  assert.equal(field({ ...draft, from: "Paylater" }), "from");
  assert.equal(field({ ...draft, category: "Tidak ada" }), "category");
  assert.equal(field({ kind: "income", amount: 1, category: "Jualan", to: "Cash", note: null, ...base }), "entry");
  for (const input of [null, 1, "x", {}, []]) assert.equal(field(input), "entry");
  // Catatan lama yang terlalu panjang tidak menghalangi perubahan lain.
  const long = [typed({ from: "Cash", category: "Makan", method: "Cash", note: "x".repeat(300) })];
  assert.equal(checkEdit(long, { ...draftOf(long, accounts), amount: 5 }, context).ok, true);
});

test("kiriman harus menyebut isi yang terakhir dilihat", () => {
  assert.equal(isEditRequest({ seen: entryTransactions(lunch) }), true);
  for (const input of [null, {}, { seen: [] }, { seen: [null] }, { seen: [{ id: null }] }, { seen: "x" }, { seen: Array(101).fill({ id: "a" }) }]) assert.equal(isEditRequest(input), false);
});

test("lembar konflik menyebut kolom yang berbeda saja", () => {
  const mine = draftOf(entryTransactions(lunch), accounts)!;
  assert.deepEqual(differences({ ...mine, amount: 1, category: "Transport", note: null, date: "2026-12-26" } as EditDraft, mine), [
    { label: "Kategori", sheet: "Transport", mine: "Makan" },
    { label: "Tanggal", sheet: "26 Des 2026", mine: "27 Des 2026" },
    { label: "Catatan", sheet: "kosong", mine: "Makan siang" },
  ]);
  assert.deepEqual(differences(mine, mine), []);
});
