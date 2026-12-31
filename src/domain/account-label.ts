import { firstAccountNames } from "./first-accounts.ts";
import type { AccountType } from "./ledger.ts";

/** Di layar, akun tunai pertama disebut dengan bahasa sehari-hari. Nama di Sheet tetap "Cash". */
export const accountLabel = (name: string) => (name === firstAccountNames.cash ? "Cash di tangan" : name);

export function listAccounts(names: readonly string[]): string {
  if (names.length === 0) return "Belum ada akun bank, tunai, atau e-wallet";
  return names.length <= 2 ? names.join(" dan ") : `${names.length} akun`;
}

export const accountTypeLabels: Partial<Record<AccountType, string>> = { bank: "Bank", ewallet: "E-wallet", cash: "Tunai" };
