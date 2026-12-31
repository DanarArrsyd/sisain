import { daysBetween, monthOf, monthRange, shiftDay, shiftMonth } from "./date.ts";
import { SALARY_CATEGORY } from "./entry-choices.ts";
import type { Ledger, Transaction } from "./ledger.ts";

export type Period = { from: string; to: string };

const MIN_DAYS = 15;

/** Akhir bulan terdekat yang jaraknya minimal 15 hari dari tanggal gaji. */
export function nextPaydayAfter(date: string): string {
  const month = monthOf(date);
  const end = monthRange(month).to;
  return daysBetween(date, end) >= MIN_DAYS ? end : monthRange(shiftMonth(month, 1)).to;
}

/** Gaji lama yang baru dicatat bisa menghasilkan tanggal yang sudah lewat, jadi dihitung dari hari ini. */
export function suggestPayday(date: string, today: string): string {
  const next = nextPaydayAfter(date);
  return next >= today ? next : nextPaydayAfter(today);
}

export const isSalary = ({ kind, category }: Pick<Transaction, "kind" | "category">) => kind === "income" && category === SALARY_CATEGORY;

/** Dari yang paling lama. Selalu ada minimal satu, dan yang terakhir berjalan sampai hari ini. */
export function periods({ accounts, transactions }: Pick<Ledger, "accounts" | "transactions">, today: string): Period[] {
  const opening = accounts.reduce((first, { openingDate }) => (openingDate < first ? openingDate : first), today);
  const salaries = transactions.filter((entry) => isSalary(entry) && entry.startsPeriod).map(({ date }) => date);
  const starts = [...new Set([opening, ...salaries])].sort();
  return starts.map((from, index) => {
    const next = starts[index + 1];
    return { from, to: next === undefined ? today : shiftDay(next, -1) };
  });
}

export const currentPeriod = (ledger: Pick<Ledger, "accounts" | "transactions">, today: string): Period => periods(ledger, today).at(-1)!;
