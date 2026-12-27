import { newestFirst, type Account, type AccountType, type Ledger } from "./ledger.ts";

/** QRIS dan Debit adalah cara bayar, bukan akun. Keduanya memotong akun bank. */
const methodAccounts = { Cash: "cash", QRIS: "bank", Debit: "bank", "E-wallet": "ewallet" } as const satisfies Record<string, AccountType>;
export type Method = keyof typeof methodAccounts;
export const isMethod = (value: unknown): value is Method => typeof value === "string" && Object.hasOwn(methodAccounts, value);

export const FEE_CATEGORY = "Biaya admin";
/** Diisi app, jadi jarang dipilih sendiri. */
const automaticCategories = [FEE_CATEGORY, "Tidak tercatat"];

const namesOf = (accounts: readonly Account[], ...types: AccountType[]) => accounts.filter(({ type }) => types.includes(type)).map(({ name }) => name);

export const accountsFor = (method: Method, accounts: readonly Account[]) => namesOf(accounts, methodAccounts[method]);
export const methodsFor = (accounts: readonly Account[]) => (Object.keys(methodAccounts) as Method[]).filter((method) => accountsFor(method, accounts).length > 0);

export const withdrawalSources = (accounts: readonly Account[]) => namesOf(accounts, "bank", "ewallet");
export const cashAccounts = (accounts: readonly Account[]) => namesOf(accounts, "cash");
export const canWithdraw = (accounts: readonly Account[]) => withdrawalSources(accounts).length > 0 && cashAccounts(accounts).length > 0;

export function expenseCategories({ categories, transactions }: Pick<Ledger, "categories" | "transactions">): string[] {
  const names = [...new Set(categories.filter(({ direction }) => direction === "out").map(({ name }) => name))];
  const rank = (name: string) =>
    automaticCategories.includes(name) ? -1 : transactions.filter(({ kind, category }) => kind === "expense" && category === name).length;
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
