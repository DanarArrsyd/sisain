import { newestFirst, type Account, type AccountType, type Ledger, type Transaction, type TransactionKind } from "./ledger.ts";

/** QRIS dan Debit adalah cara bayar, bukan akun. Keduanya memotong akun bank. */
const methodAccounts = { Cash: "cash", QRIS: "bank", Debit: "bank", "E-wallet": "ewallet" } as const satisfies Record<string, AccountType>;
export type Method = keyof typeof methodAccounts;
export const isMethod = (value: unknown): value is Method => typeof value === "string" && Object.hasOwn(methodAccounts, value);

export const FEE_CATEGORY = "Biaya admin";
export const UNTRACKED_CATEGORY = "Tidak tercatat";
/** Kategori tagihan yang kolom kategorinya kosong. */
export const BILL_CATEGORY = "Tagihan";
export const BONUS_CATEGORY = "Bonus";
/** Punya jenis catatan sendiri, karena bisa memulai periode baru. */
export const SALARY_CATEGORY = "Gaji";
/** Diisi app, jadi jarang dipilih sendiri. */
const automaticCategories = [FEE_CATEGORY, UNTRACKED_CATEGORY];
export const isAutomatic = (name: string) => automaticCategories.includes(name);

const namesOf = (accounts: readonly Account[], ...types: AccountType[]) => accounts.filter(({ type }) => types.includes(type)).map(({ name }) => name);

export const accountsFor = (method: Method, accounts: readonly Account[]) => namesOf(accounts, methodAccounts[method]);
export const methodsFor = (accounts: readonly Account[]) => (Object.keys(methodAccounts) as Method[]).filter((method) => accountsFor(method, accounts).length > 0);

export const withdrawalSources = (accounts: readonly Account[]) => namesOf(accounts, "bank", "ewallet");
export const cashAccounts = (accounts: readonly Account[]) => namesOf(accounts, "cash");
export const liquidAccounts = (accounts: readonly Account[]) => namesOf(accounts, "bank", "cash", "ewallet");
export const canWithdraw = (accounts: readonly Account[]) => withdrawalSources(accounts).length > 0 && cashAccounts(accounts).length > 0;

export function expenseCategories({ categories, transactions }: Pick<Ledger, "categories" | "transactions">): string[] {
  const names = [...new Set(categories.filter(({ direction }) => direction === "out").map(({ name }) => name))];
  return byUse(names, "expense", transactions);
}

/** Yang diisi app sendiri tidak ditawarkan. Tagihan selalu ada, dan kategorinya dibuat saat pertama dibayar. */
export function billCategories({ categories }: Pick<Ledger, "categories">): string[] {
  const names = categories.filter(({ name, direction }) => direction === "out" && !isAutomatic(name)).map(({ name }) => name);
  return [...new Set([BILL_CATEGORY, ...names])];
}

/** Gaji selalu di depan. Bonus tetap ditawarkan di Sheet lama yang belum memilikinya, dan kategorinya dibuat saat pertama dipakai. */
export function incomeCategories({ categories, transactions }: Pick<Ledger, "categories" | "transactions">): string[] {
  const names = categories.filter(({ direction }) => direction === "in").map(({ name }) => name);
  const missing = names.includes(BONUS_CATEGORY) ? [] : [BONUS_CATEGORY];
  const others = [...new Set([...missing, ...names, UNTRACKED_CATEGORY])].filter((name) => name !== SALARY_CATEGORY);
  return [SALARY_CATEGORY, ...byUse(others, "income", transactions)];
}

/** Null kalau tidak ada akun yang bisa menerima uang. */
export function lastIncomeAccount({ accounts, transactions }: Pick<Ledger, "accounts" | "transactions">): string | null {
  const options = liquidAccounts(accounts);
  const last = newestFirst(transactions).find(({ kind, to }) => kind === "income" && to !== null && options.includes(to));
  return last?.to ?? options[0] ?? null;
}

/** Yang tersering di depan. Yang sama seringnya mengikuti urutan semula, dan yang diisi app selalu di belakang. */
function byUse(names: string[], kind: TransactionKind, transactions: readonly Transaction[]): string[] {
  const rank = (name: string) => (isAutomatic(name) ? -1 : transactions.filter((entry) => entry.kind === kind && entry.category === name).length);
  return names.sort((a, b) => rank(b) - rank(a));
}

/** Null kalau tidak ada akun yang bisa dipakai belanja. */
export function lastChoice({ accounts, transactions }: Pick<Ledger, "accounts" | "transactions">): { method: Method; from: string } | null {
  const methods = methodsFor(accounts);
  const last = newestFirst(transactions).find(({ kind, method }) => kind === "expense" && isMethod(method) && methods.includes(method));
  const method = (last?.method as Method | undefined) ?? methods[0];
  if (!method) return null;
  const options = accountsFor(method, accounts);
  return { method, from: last?.from && options.includes(last.from) ? last.from : options[0]! };
}
