import assert from "node:assert/strict";
import { test } from "node:test";
import { everything, firstEvents, groupEvents, history, type HistoryQuery } from "./history.ts";
import { balances, type Account, type Transaction } from "./ledger.ts";

const account = (name: string, type: Account["type"], openingBalance = 0): Account => ({ name, type, openingBalance, openingDate: "2026-12-01", counted: true });
const base = { date: "2026-12-27", time: null, from: null, to: null, category: null, method: null, link: null, group: null, startsPeriod: false, note: null };
let made = 0;
const make = (kind: Transaction["kind"], amount: number, rest: Partial<Transaction>): Transaction => ({ ...base, id: `t${++made}`, kind, amount, ...rest });
const spend = (amount: number, from: string, rest: Partial<Transaction> = {}) => make("expense", amount, { from, category: "Makan", ...rest });
const receive = (amount: number, to: string, rest: Partial<Transaction> = {}) => make("income", amount, { to, category: "Jualan", ...rest });
const move = (amount: number, from: string, to: string, rest: Partial<Transaction> = {}) => make("transfer", amount, { from, to, ...rest });

const december = { ...everything, from: "2026-12-01", to: "2026-12-31" };
const show = (accounts: Account[], transactions: Transaction[], query: Partial<HistoryQuery> = {}) => history({ accounts, transactions }, { ...december, ...query });
const events = (result: ReturnType<typeof history>) => result.days.flatMap((day) => day.events);
const ids = (result: ReturnType<typeof history>) => events(result).map(({ rows }) => rows.map(({ id }) => id));

const bank = account("M-Banking", "bank", 3_000_000);
const cash = account("Cash", "cash");
const gopay = account("GoPay", "ewallet", 250_000);

/** Angka uji baris 1 sampai 3 di docs/RULES.md, lalu "Lanjutan dari baris 3". */
const tested = () => [
  move(500_000, "M-Banking", "Cash", { time: "08:00", note: "Tarik tunai" }),
  spend(25_000, "Cash", { time: "09:00" }),
  spend(40_000, "M-Banking", { time: "10:00" }),
  receive(150_000, "M-Banking", { time: "11:00" }),
  move(100_000, "M-Banking", "GoPay", { time: "12:00", group: "g1" }),
  spend(1_000, "M-Banking", { time: "12:00", group: "g1", category: "Biaya admin" }),
  spend(25_000, "Cash", { time: "13:00", category: "Tidak tercatat" }),
  receive(10_000, "GoPay", { time: "14:00", category: "Tidak tercatat" }),
];

test("total dan saldo berjalan cocok dengan angka uji di docs/RULES.md", () => {
  const accounts = [bank, cash, gopay];
  const all = tested();
  assert.deepEqual([show(accounts, all.slice(0, 3)).out, show(accounts, all.slice(0, 3)).in], [65_000, 0]);
  assert.deepEqual([show(accounts, all).out, show(accounts, all).in], [91_000, 160_000]);

  const running = events(show(accounts, all, { account: "M-Banking" })).map(({ balance }) => balance);
  assert.deepEqual(running, [2_509_000, 2_610_000, 2_460_000, 2_500_000]);
  for (const { name } of accounts) {
    assert.equal(events(show(accounts, all, { account: name }))[0]!.balance, balances(accounts, all).get(name));
  }
  assert.ok(events(show(accounts, all)).every(({ balance }) => balance === null));
});

test("contoh Mutasi M-Banking di docs/RULES.md", () => {
  const accounts = [account("M-Banking", "bank", 5_350_000), cash, account("Paylater", "debt")];
  const day = (date: string) => ({ date, time: "10:00" });
  const all = [
    spend(1_500_000, "M-Banking", day("2026-12-01")), spend(800_000, "M-Banking", day("2026-12-05")), spend(600_000, "Paylater", day("2026-12-10")),
    spend(200_000, "M-Banking", day("2026-12-24")), receive(150_000, "M-Banking", day("2026-12-25")), move(500_000, "M-Banking", "Cash", day("2026-12-26")),
    spend(25_000, "Cash", day("2026-12-26")), spend(40_000, "M-Banking", day("2026-12-27")),
  ];
  assert.deepEqual([show(accounts, all).out, show(accounts, all).in], [3_165_000, 150_000]);
  const mutation = show(accounts, all, { account: "M-Banking" });
  assert.deepEqual([mutation.out, mutation.in, mutation.count], [2_540_000, 150_000, 6]);
  assert.deepEqual(events(mutation).map(({ balance }) => balance), [2_460_000, 2_500_000, 3_000_000, 2_850_000, 3_050_000, 3_850_000]);
  assert.deepEqual(mutation.days.map(({ out, in: incoming }) => [out, incoming]), [[40_000, 0], [0, 0], [0, 150_000], [200_000, 0], [800_000, 0], [1_500_000, 0]]);
});

test("jenis menyaring daftar dan total harian, tetapi tidak mengubah total di atas", () => {
  const all = tested();
  for (const [kind, count, day] of [["out", 4, [91_000, 0]], ["in", 2, [0, 160_000]], ["move", 2, [0, 0]]] as const) {
    const result = show([bank, cash, gopay], all, { kind });
    assert.deepEqual([result.out, result.in, result.count], [91_000, 160_000, count]);
    assert.deepEqual([result.days[0]!.out, result.days[0]!.in], day);
  }
});

test("refund mengurangi total keluar dan ikut di pilihan Keluar, sedangkan Sisih dan Lepas hanya di Semua", () => {
  const all = [spend(600_000, "M-Banking"), make("refund", 100_000, { to: "M-Banking", category: "Makan" }), make("setAside", 5, { from: "M-Banking" }), make("release", 5, { to: "M-Banking" })];
  const result = show([bank], all, { account: "M-Banking" });
  assert.deepEqual([result.out, result.in, result.count], [500_000, 0, 4]);
  assert.equal(events(result)[0]!.balance, 2_500_000);
  assert.equal(show([bank], all, { kind: "out" }).count, 2);
  assert.equal(show([bank], all, { kind: "in" }).count + show([bank], all, { kind: "move" }).count, 0);
});

test("satu grup menjadi satu kejadian dengan Pindah sebagai baris utama, walaupun tersortir terpisah di Sheet", () => {
  const fee = spend(1_000, "M-Banking", { time: "12:00", group: "g", category: "Biaya admin" });
  const other = spend(9_000, "M-Banking", { time: "12:00" });
  const transfer = move(100_000, "M-Banking", "Cash", { time: "12:00", group: "g" });
  const result = show([bank, cash], [fee, other, transfer], { account: "M-Banking" });
  assert.deepEqual(ids(result), [[transfer.id, fee.id], [other.id]]);
  assert.deepEqual(events(result).map(({ balance }) => balance), [2_890_000, 2_991_000]);
  // Yang disaring adalah barisnya, jadi biayanya bisa tampil sendiri.
  assert.deepEqual(ids(show([bank, cash], [fee, transfer], { kind: "out" })), [[fee.id]]);
  assert.deepEqual(ids(show([bank, cash], [fee, transfer], { category: "Biaya admin" })), [[fee.id]]);
  assert.deepEqual(ids(show([bank, cash], [fee, transfer], { account: "Cash" })), [[transfer.id]]);
  assert.equal(groupEvents([fee, { ...transfer, date: "2026-12-26" }]).length, 2);
});

test("pencarian mengenai nama dan catatan, berlaku untuk satu kejadian, dan mengubah total", () => {
  const all = [
    move(100_000, "M-Banking", "Cash", { note: "Tarik tunai", group: "g" }), spend(6_500, "M-Banking", { category: "Biaya admin", group: "g" }),
    spend(20_000, "Cash", { note: "Kopi susu" }), move(5, "Cash", "M-Banking"),
  ];
  assert.deepEqual([show([bank, cash], all, { search: "  KOPI " }).out, show([bank, cash], all, { search: "kopi" }).count], [20_000, 1]);
  const withdrawal = show([bank, cash], all, { search: "tarik" });
  assert.deepEqual([withdrawal.count, withdrawal.out, events(withdrawal)[0]!.rows.length], [1, 6_500, 2]);
  assert.equal(show([bank, cash], all, { search: "pindah" }).count, 1);
  assert.equal(show([bank, cash], all, { search: "tidak ada" }).count, 0);
});

test("rentang tidak memengaruhi saldo berjalan, dan tanggal ujungnya ikut", () => {
  const all = [spend(1, "M-Banking", { date: "2026-12-31" }), spend(2, "M-Banking", { date: "2027-01-01" }), spend(4, "M-Banking", { date: "2027-01-31" })];
  const january = show([bank], all, { from: "2027-01-01", to: "2027-01-31", account: "M-Banking" });
  assert.deepEqual([january.out, events(january).map(({ balance }) => balance)], [6, [2_999_993, 2_999_997]]);
  assert.equal(show([bank], all).out, 1);
});

test("urutan: jam terbaru, lalu yang lebih bawah di Sheet, dan tanpa jam paling bawah", () => {
  const [none, early, late] = [spend(1, "Cash"), spend(2, "Cash", { time: "12:00" }), spend(3, "Cash", { time: "12:00" })];
  assert.deepEqual(ids(show([cash], [none!, early!, late!])), [[late!.id], [early!.id], [none!.id]]);
});

test("50 pertama memotong daftar, tetapi total harinya tetap lengkap", () => {
  const all = [...Array.from({ length: 60 }, () => spend(1_000, "Cash")), spend(7, "Cash", { date: "2026-12-26" })];
  const { days } = show([cash], all);
  const first = firstEvents(days, 50);
  assert.deepEqual(first.map((day) => [day.date, day.events.length, day.out]), [["2026-12-27", 50, 60_000]]);
  assert.deepEqual(firstEvents(days, 100).map((day) => day.events.length), [60, 1]);
});
