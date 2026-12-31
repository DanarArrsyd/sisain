import { SALARY_CATEGORY } from "./entry-choices.ts";
import type { Account, Bill, Category, Transaction, TransactionKind } from "./ledger.ts";
import { MAX_AMOUNT } from "./money.ts";

/** Isi sel yang ada, tetapi tidak bisa dibaca sebagai jenis datanya. */
export type Unreadable = { unreadable: string };
type Raw<T> = T | null | Unreadable;

export type RawTransaction = {
  id: string | null;
  date: Raw<string>;
  time: Raw<string>;
  kind: Raw<TransactionKind>;
  amount: Raw<number>;
  from: string | null;
  to: string | null;
  category: string | null;
  method: string | null;
  link: string | null;
  group: string | null;
  startsPeriod: boolean | null;
  note: string | null;
};
export type CheckContext = { today: string; accounts: readonly Account[]; categories: readonly Category[]; /** Hanya dibutuhkan untuk membayar tagihan. */ bills?: readonly Bill[] };
type Result = { ok: true; transaction: Transaction } | { ok: false; problem: string };

const isUnreadable = (value: unknown): value is Unreadable => typeof value === "object" && value !== null;

/** Akun yang wajib diisi untuk tiap jenis. Sisih dan Lepas tidak memindahkan uang, jadi bebas. */
const requirements: Partial<Record<TransactionKind, { label: string; from: boolean; to: boolean; category?: Category["direction"] }>> = {
  income: { label: "Masuk", from: false, to: true, category: "in" },
  expense: { label: "Keluar", from: true, to: false, category: "out" },
  transfer: { label: "Pindah", from: true, to: true },
  refund: { label: "Refund", from: false, to: true, category: "out" },
};

export function checkTransaction(raw: RawTransaction, { today, accounts, categories }: CheckContext): Result {
  const fail = (problem: string): Result => ({ ok: false, problem });
  const { date, time, kind, amount, from, to, category } = raw;

  if (date === null) return fail("Tanggal kosong");
  if (isUnreadable(date)) return fail(`Tanggal tidak terbaca: ${date.unreadable}`);
  if (date > today) return fail("Tanggal belum terjadi");
  if (isUnreadable(time)) return fail(`Jam tidak terbaca: ${time.unreadable}`);
  if (kind === null) return fail("Jenis kosong");
  if (isUnreadable(kind)) return fail(`Jenis "${kind.unreadable}" tidak dikenal`);
  if (amount === null) return fail("Nominal kosong");
  if (isUnreadable(amount) || !Number.isInteger(amount) || amount <= 0 || amount > MAX_AMOUNT) {
    return fail("Nominal harus angka bulat lebih dari 0");
  }

  const required = requirements[kind];
  if (required) {
    if (required.from && from === null) return fail("Akun asal kosong");
    if (required.to && to === null) return fail("Akun tujuan kosong");
    if (!required.from && from !== null) return fail(`Akun asal harus kosong untuk ${required.label}`);
    if (!required.to && to !== null) return fail(`Akun tujuan harus kosong untuk ${required.label}`);
    if (from !== null && from === to) return fail("Akun asal dan tujuan sama");
  }
  for (const name of [from, to]) {
    if (name === null) continue;
    const account = accounts.find((entry) => entry.name === name);
    if (!account) return fail(`Akun "${name}" tidak ada di daftar akun`);
    if (date < account.openingDate) return fail(`Sebelum tanggal saldo awal ${name}`);
  }
  if (required?.category) {
    if (category === null) return fail("Kategori kosong");
    const matches = categories.filter(({ name }) => name === category);
    if (!matches.length) return fail(`Kategori "${category}" tidak ada di daftar kategori`);
    if (!matches.some(({ direction }) => direction === required.category)) {
      return fail(`Kategori "${category}" bukan kategori ${required.category === "in" ? "masuk" : "keluar"}`);
    }
  }
  // Hanya Gaji yang bisa memulai periode, dan kotak yang dikosongkan di Sheet berarti ya.
  const startsPeriod = kind === "income" && category === SALARY_CATEGORY && (raw.startsPeriod ?? true);
  return { ok: true, transaction: { ...raw, date, time, kind, amount, startsPeriod } };
}
