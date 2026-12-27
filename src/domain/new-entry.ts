import { checkTransaction, type CheckContext } from "./check-transaction.ts";
import { isDate } from "./date.ts";
import { FEE_CATEGORY, accountsFor, cashAccounts, isMethod, withdrawalSources } from "./entry-choices.ts";
import type { Category, Transaction } from "./ledger.ts";
import { MAX_AMOUNT, isBalance } from "./money.ts";

export const MAX_NOTE = 200;

type Base = { id: string; date: string; time: string; amount: number };
export type Expense = Base & { kind: "expense"; category: string; method: string; from: string; note: string | null };
export type Withdrawal = Base & { kind: "withdrawal"; from: string; to: string; fee: number };
export type Entry = Expense | Withdrawal;

export type EntryField = "entry" | "amount" | "category" | "from" | "date" | "note" | "fee";
export type EntryResult =
  | { ok: true; transactions: Transaction[]; newCategory: Category | null }
  | { ok: false; field: EntryField; problem: string };

const blank = { to: null, category: null, method: null, link: null, group: null, startsPeriod: false, note: null };

/** Diturunkan dari ID kejadian, supaya kiriman ulang tidak membuat baris baru. */
export const feeId = (id: string) => `${id}-biaya`;

/** Baris yang ditulis untuk satu kejadian, sesuai tabel "Kejadian ke transaksi" di docs/RULES.md. */
export function entryTransactions(entry: Entry): Transaction[] {
  const { id, date, time, amount, from } = entry;
  const base = { ...blank, id, date, time, amount, from };
  if (entry.kind === "expense") {
    return [{ ...base, kind: "expense", category: entry.category, method: entry.method, note: entry.note?.replace(/\s+/g, " ").trim() || null }];
  }
  const group = entry.fee > 0 ? id : null;
  const transfer: Transaction = { ...base, kind: "transfer", to: entry.to, group, note: "Tarik tunai" };
  return group ? [transfer, { ...base, id: feeId(id), kind: "expense", amount: entry.fee, category: FEE_CATEGORY, group }] : [transfer];
}

const isId = (value: unknown) => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value);
const isTime = (value: unknown) => typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** Memeriksa isian dari HP. Dipakai di form dan sekali lagi di server terhadap isi Sheet yang baru dibaca. */
export function checkEntry(input: unknown, context: CheckContext): EntryResult {
  const fail = (field: EntryField, problem: string): EntryResult => ({ ok: false, field, problem });
  const { accounts, categories } = context;
  const entry = input as Entry;
  if (typeof input !== "object" || input === null || !isId(entry.id)) return fail("entry", "Catatan tidak dikenal");
  if (entry.kind !== "expense" && entry.kind !== "withdrawal") return fail("entry", "Jenis catatan tidak dikenal");
  if (!isBalance(entry.amount) || entry.amount === 0) return fail("amount", entry.amount > MAX_AMOUNT ? "Nominal terlalu besar." : "Isi nominal lebih dari Rp0.");

  let newCategory: Category | null = null;
  if (entry.kind === "expense") {
    if (!categories.some(({ name, direction }) => name === entry.category && direction === "out")) return fail("category", "Pilih kategori.");
    if (!isMethod(entry.method) || !accountsFor(entry.method, accounts).includes(entry.from)) return fail("from", "Pilih cara bayar dan akunnya.");
    if (entry.note !== null && (typeof entry.note !== "string" || entry.note.length > MAX_NOTE)) return fail("note", `Catatan paling panjang ${MAX_NOTE} huruf.`);
  } else {
    if (!withdrawalSources(accounts).includes(entry.from) || !cashAccounts(accounts).includes(entry.to)) return fail("from", "Pilih akun asal dan akun tunai.");
    if (!isBalance(entry.fee)) return fail("fee", "Isi biaya admin dengan angka bulat, atau Rp0.");
    if (entry.fee > 0 && !categories.some(({ name, direction }) => name === FEE_CATEGORY && direction === "out")) newCategory = { name: FEE_CATEGORY, direction: "out" };
  }
  if (!isDate(entry.date) || !isTime(entry.time)) return fail("date", "Isi tanggal dan jam.");

  const transactions = entryTransactions(entry);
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
