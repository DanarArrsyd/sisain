export type AccountType = "bank" | "cash" | "ewallet" | "debt" | "receivable" | "entrusted" | "lent";
export type Account = { name: string; type: AccountType; openingBalance: number; openingDate: string; counted: boolean };
export type Category = { name: string; direction: "in" | "out" };
export type TransactionKind = "income" | "expense" | "transfer" | "refund" | "setAside" | "release";
export type Transaction = {
  /** Null hanya sesaat, untuk baris Sheet yang ID-nya belum sempat ditulis. */
  id: string | null;
  date: string;
  time: string | null;
  kind: TransactionKind;
  amount: number;
  from: string | null;
  to: string | null;
  category: string | null;
  method: string | null;
  link: string | null;
  group: string | null;
  startsPeriod: boolean;
  note: string | null;
};
/** DueDate adalah jatuh tempo pertama. Day adalah tanggal tiap bulan, yang bisa lebih besar dari tanggal di DueDate kalau bulannya pendek. */
export type Bill = { id: string; name: string; amount: number; category: string; dueDate: string; day: number; recurring: boolean; active: boolean };
export type RowIssue = { tab: string; row: number; problem: string };
export type Ledger = { accounts: Account[]; categories: Category[]; transactions: Transaction[]; bills: Bill[]; issues: RowIssue[]; /** Perkiraan gajian berikutnya. Null kalau belum diisi. */ nextPayday: string | null };

const liquidTypes: readonly AccountType[] = ["bank", "cash", "ewallet"];
export const isLiquid = ({ type }: Account) => liquidTypes.includes(type);

/** Menyisihkan dan melepas hanya mengubah dana Rencana, jadi saldo akunnya tetap. */
const movesMoney = ({ kind }: Transaction) => kind !== "setAside" && kind !== "release";

/** Perubahan saldo satu akun karena satu transaksi. */
export const balanceChange = (transaction: Transaction, account: string): number =>
  movesMoney(transaction) ? (transaction.to === account ? transaction.amount : 0) - (transaction.from === account ? transaction.amount : 0) : 0;

export function balances(accounts: readonly Account[], transactions: readonly Transaction[]): Map<string, number> {
  const result = new Map(accounts.map(({ name, openingBalance }) => [name, openingBalance]));
  const add = (name: string | null, amount: number) => {
    const current = name === null ? undefined : result.get(name);
    if (current !== undefined) result.set(name!, current + amount);
  };
  for (const transaction of transactions) {
    if (!movesMoney(transaction)) continue;
    add(transaction.from, -transaction.amount);
    add(transaction.to, transaction.amount);
  }
  return result;
}

export function availableMoney(accounts: readonly Account[], transactions: readonly Transaction[]): number {
  const all = balances(accounts, transactions);
  return accounts.filter(isLiquid).reduce((sum, { name }) => sum + all.get(name)!, 0);
}

export function spentOn(transactions: readonly Transaction[], date: string, category?: string): number {
  return transactions
    .filter((entry) => entry.kind === "expense" && entry.date === date && (category === undefined || entry.category === category))
    .reduce((sum, { amount }) => sum + amount, 0);
}

/** Baris tanpa jam ada di paling bawah harinya. Di menit yang sama, baris yang lebih bawah di Sheet dianggap lebih baru. */
export function newestFirst(transactions: readonly Transaction[]): Transaction[] {
  const key = ({ date, time }: Transaction) => `${date} ${time ?? ""}`;
  return [...transactions].reverse().sort((a, b) => (key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : 0));
}
