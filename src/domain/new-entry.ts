import { billLink, isDueMonth } from "./bills.ts";
import { checkTransaction, type CheckContext } from "./check-transaction.ts";
import { isDate } from "./date.ts";
import { BILL_CATEGORY, BONUS_CATEGORY, FEE_CATEGORY, SALARY_CATEGORY, UNTRACKED_CATEGORY, accountsFor, cashAccounts, isMethod, liquidAccounts, withdrawalSources } from "./entry-choices.ts";
import type { Bill, Category, Transaction } from "./ledger.ts";
import { MAX_AMOUNT, isBalance } from "./money.ts";

export const MAX_NOTE = 200;

type Base = { id: string; date: string; time: string; amount: number };
export type Expense = Base & { kind: "expense"; category: string; method: string; from: string; note: string | null };
export type Income = Base & { kind: "income"; category: string; to: string; note: string | null };
/** Kategorinya selalu Gaji. NextPayday null berarti perkiraan yang tersimpan tidak diubah. */
export type Salary = Base & { kind: "salary"; to: string; note: string | null; startsPeriod: boolean; nextPayday: string | null };
export type Withdrawal = Base & { kind: "withdrawal"; from: string; to: string; fee: number };
export type Transfer = Base & { kind: "transfer"; from: string; to: string; fee: number };
/** Nominalnya selisih. Expected adalah saldo yang dilihat pengguna, supaya selisih yang sudah basi bisa ditolak. */
export type Adjustment = Base & { kind: "adjustment"; account: string; direction: Category["direction"]; expected: number };
/** Kategori dan namanya diambil dari tagihan di Sheet, bukan dari HP. Month adalah bulan jatuh temponya. */
export type BillPayment = Base & { kind: "bill"; bill: string; month: string; from: string };
export type Entry = Expense | Income | Salary | Withdrawal | Transfer | Adjustment | BillPayment;

/** Selisih uang asli terhadap saldo di Sisain. Uang asli kurang berarti keluar. */
export const balanceGap = (expected: number, actual: number): Pick<Adjustment, "amount" | "direction"> => ({
  amount: Math.abs(actual - expected),
  direction: actual < expected ? "out" : "in",
});

export type EntryField = "entry" | "amount" | "category" | "from" | "to" | "date" | "note" | "fee" | "payday";
export type EntryResult =
  | { ok: true; transactions: Transaction[]; newCategory: Category | null }
  | { ok: false; field: EntryField; problem: string };

const blank = { from: null, to: null, category: null, method: null, link: null, group: null, startsPeriod: false, note: null };

/** Diturunkan dari ID kejadian, supaya kiriman ulang tidak membuat baris baru. */
export const feeId = (id: string) => `${id}-biaya`;
export const tidyNote = (note: string | null) => note?.replace(/\s+/g, " ").trim() || null;

/** Baris yang ditulis untuk satu kejadian, sesuai tabel "Kejadian ke transaksi" di docs/RULES.md. */
export function entryTransactions(entry: Entry, bills: readonly Bill[] = []): Transaction[] {
  const { id, date, time, amount } = entry;
  const base = { ...blank, id, date, time, amount };
  switch (entry.kind) {
    case "expense":
      return [{ ...base, kind: "expense", from: entry.from, category: entry.category, method: entry.method, note: tidyNote(entry.note) }];
    case "income":
      return [{ ...base, kind: "income", to: entry.to, category: entry.category, note: tidyNote(entry.note) }];
    case "salary":
      return [{ ...base, kind: "income", to: entry.to, category: SALARY_CATEGORY, startsPeriod: entry.startsPeriod, note: tidyNote(entry.note) }];
    case "bill": {
      const bill = bills.find((item) => item.id === entry.bill);
      return [{ ...base, kind: "expense", from: entry.from, category: bill?.category ?? null, link: billLink(entry.bill, entry.month), note: bill?.name ?? null }];
    }
    case "adjustment": {
      const row = { ...base, category: UNTRACKED_CATEGORY, note: "Cocokkan saldo" };
      return [entry.direction === "out" ? { ...row, kind: "expense", from: entry.account } : { ...row, kind: "income", to: entry.account }];
    }
    default: {
      const { from, to, fee } = entry;
      const group = fee > 0 ? id : null;
      const transfer: Transaction = { ...base, kind: "transfer", from, to, group, note: entry.kind === "withdrawal" ? "Tarik tunai" : null };
      return group ? [transfer, { ...base, id: feeId(id), kind: "expense", amount: fee, from, category: FEE_CATEGORY, group }] : [transfer];
    }
  }
}

export const isId = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const isTime = (value: unknown) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

const entryKinds = ["expense", "income", "salary", "withdrawal", "transfer", "adjustment", "bill"];
/** Kategori bawaan yang boleh dibuat app kalau belum ada di Sheet. */
const creatable: readonly Category[] = [
  { name: FEE_CATEGORY, direction: "out" },
  { name: UNTRACKED_CATEGORY, direction: "out" },
  { name: UNTRACKED_CATEGORY, direction: "in" },
  { name: BILL_CATEGORY, direction: "out" },
  { name: BONUS_CATEGORY, direction: "in" },
  { name: SALARY_CATEGORY, direction: "in" },
];

/** Memeriksa isian dari HP. Dipakai di form dan sekali lagi di server terhadap isi Sheet yang baru dibaca. */
export function checkEntry(input: unknown, context: CheckContext): EntryResult {
  const fail = (field: EntryField, problem: string): EntryResult => ({ ok: false, field, problem });
  const { accounts, categories } = context;
  const entry = input as Entry;
  if (typeof input !== "object" || input === null || !isId(entry.id)) return fail("entry", "Catatan tidak dikenal");
  if (!entryKinds.includes(entry.kind)) return fail("entry", "Jenis catatan tidak dikenal");
  if (!isBalance(entry.amount) || entry.amount === 0) return fail("amount", entry.amount > MAX_AMOUNT ? "Nominal terlalu besar." : "Isi nominal lebih dari Rp0.");

  const has = (list: readonly Category[], name: string, direction: Category["direction"]) => list.some((item) => item.name === name && item.direction === direction);
  const usable = (name: string, direction: Category["direction"]) => has(categories, name, direction) || has(creatable, name, direction);
  const noteFits = (note: unknown) => note === null || (typeof note === "string" && note.length <= MAX_NOTE);
  switch (entry.kind) {
    case "expense":
      if (!usable(entry.category, "out")) return fail("category", "Pilih kategori.");
      if (!isMethod(entry.method) || !accountsFor(entry.method, accounts).includes(entry.from)) return fail("from", "Pilih cara bayar dan akunnya.");
      if (!noteFits(entry.note)) return fail("note", `Catatan paling panjang ${MAX_NOTE} huruf.`);
      break;
    case "income":
      if (!usable(entry.category, "in") || entry.category === SALARY_CATEGORY) return fail("category", "Pilih dari mana uangnya.");
      if (!liquidAccounts(accounts).includes(entry.to)) return fail("to", "Pilih akun yang menerima uang.");
      if (!noteFits(entry.note)) return fail("note", `Catatan paling panjang ${MAX_NOTE} huruf.`);
      break;
    case "salary":
      if (!liquidAccounts(accounts).includes(entry.to)) return fail("to", "Pilih akun yang menerima uang.");
      if (!noteFits(entry.note)) return fail("note", `Catatan paling panjang ${MAX_NOTE} huruf.`);
      if (typeof entry.startsPeriod !== "boolean") return fail("entry", "Catatan tidak dikenal");
      if (entry.nextPayday !== null && !(entry.startsPeriod && isDate(entry.nextPayday) && entry.nextPayday >= context.today)) {
        return fail("payday", "Pilih hari ini atau tanggal sesudahnya.");
      }
      break;
    case "bill": {
      const bill = context.bills?.find(({ id }) => id === entry.bill);
      if (!bill || !isDueMonth(bill, entry.month)) return fail("entry", "Tagihan ini sudah berubah di Sheet. Tutup, lalu coba lagi.");
      if (!usable(bill.category, "out")) return fail("entry", `Kategori "${bill.category}" tidak ada di daftar kategori.`);
      if (!liquidAccounts(accounts).includes(entry.from)) return fail("from", "Pilih akun untuk membayar.");
      break;
    }
    case "adjustment":
      if (!liquidAccounts(accounts).includes(entry.account)) return fail("from", "Pilih akun yang dicocokkan.");
      if (!Number.isSafeInteger(entry.expected) || (entry.direction !== "in" && entry.direction !== "out")) return fail("entry", "Catatan tidak dikenal");
      break;
    default: {
      const [sources, targets] = entry.kind === "withdrawal" ? [withdrawalSources(accounts), cashAccounts(accounts)] : [liquidAccounts(accounts), liquidAccounts(accounts)];
      if (!sources.includes(entry.from) || !targets.includes(entry.to)) return fail("from", "Pilih akun asal dan akun tujuan.");
      if (entry.from === entry.to) return fail("from", "Pilih akun tujuan yang berbeda.");
      if (!isBalance(entry.fee)) return fail("fee", "Isi biaya admin dengan angka bulat, atau Rp0.");
    }
  }
  if (!isDate(entry.date) || !isTime(entry.time)) return fail("date", "Isi tanggal dan jam.");

  const transactions = entryTransactions(entry, context.bills);
  // Paling banyak satu, karena tiap kejadian hanya memakai satu kategori.
  const newCategory =
    transactions.flatMap(({ kind, category }) => {
      const direction = kind === "income" ? "in" : "out";
      return category === null || has(categories, category, direction) ? [] : [{ name: category, direction } as const];
    })[0] ?? null;
  const known = newCategory ? { ...context, categories: [...categories, newCategory] } : context;
  for (const transaction of transactions) {
    // Yang tersisa hanya kesalahan tanggal, karena kolom lain sudah diperiksa di atas.
    const result = checkTransaction(transaction, known);
    if (!result.ok) return fail("date", `${result.problem}.`);
  }
  return { ok: true, transactions, newCategory };
}

const fields = ["id", "date", "time", "kind", "amount", "from", "to", "category", "method", "link", "group", "startsPeriod", "note"] as const satisfies (keyof Transaction)[];

export function sameTransactions(existing: readonly Transaction[], wanted: readonly Transaction[]): boolean {
  return existing.length === wanted.length && wanted.every((entry) => existing.some((other) => fields.every((name) => other[name] === entry[name])));
}
