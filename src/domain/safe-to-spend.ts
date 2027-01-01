import { billsNow } from "./bills.ts";
import { daysBetween } from "./date.ts";
import { balances, isLiquid, spentOn, type Ledger } from "./ledger.ts";
import { speakRupiah } from "./money.ts";
import { isSalary } from "./period.ts";

type Source = Pick<Ledger, "accounts" | "transactions" | "bills" | "nextPayday">;
export type Safety = {
  /** Uang di akun yang ikut dihitung, beserta nama akunnya. */
  money: number;
  accounts: string[];
  /** Yang harus dibayar sebelum gajian. */
  due: number;
  dueCount: number;
  /** Negatif berarti dananya kurang sampai gajian. */
  free: number;
  allowance: number;
  spent: number;
  /** Negatif berarti belanja hari ini melewati jatahnya. */
  safe: number;
  /** Negatif berarti perkiraan gajiannya sudah lewat. */
  daysLeft: number;
};

const isObligation = (link: string | null) => link !== null && /^(tagihan|cicilan|rencana):/.test(link);

function dailySpending({ accounts, transactions }: Source, today: string): number {
  const counted = new Set(accounts.filter((account) => isLiquid(account) && account.counted).map(({ name }) => name));
  return spentOn(transactions.filter(({ from, link }) => from !== null && counted.has(from) && !isObligation(link)), today);
}

/** Null kalau perkiraan gajian belum diisi. Dana Rencana, titipan, cicilan, dan utang menyusul bersama fiturnya. */
export function safeToSpend(ledger: Source, today: string): Safety | null {
  if (ledger.nextPayday === null) return null;
  const accounts = ledger.accounts.filter((account) => isLiquid(account) && account.counted).map(({ name }) => name);
  const all = balances(ledger.accounts, ledger.transactions);
  const money = accounts.reduce((sum, name) => sum + all.get(name)!, 0);
  const { total: due, overdue, upcoming } = billsNow(ledger, today);
  const free = money - due;
  const spent = dailySpending(ledger, today);
  const daysLeft = daysBetween(today, ledger.nextPayday);
  const allowance = Math.floor((free + spent) / Math.max(1, daysLeft));
  return { money, accounts, due, dueCount: overdue.length + upcoming.length, free, allowance, spent, safe: allowance - spent, daysLeft };
}

const MAX_SPEECH = 50;
const MAX_SPEECHES = 5;
const COFFEE = 25_000;

/** Ucapan Si Sisa selama uangnya masih aman. Yang pertama tentang hari ini, dan sisanya bergantian menurut seed dari 0 sampai 1. */
export function speeches(ledger: Source, today: string, seed: number): string[] {
  const safety = safeToSpend(ledger, today);
  const food = spentOn(ledger.transactions, today, "Makan");
  const spending = dailySpending(ledger, today) === 0 ? "Belum jajan hari ini. Rekor?" : food > 0 ? `Makan hari ini ${speakRupiah(food)}. Kenyang?` : null;
  const isPayday = ledger.transactions.some((row) => isSalary(row) && row.startsPeriod && row.date === today);

  let mood: string | null = null;
  const others: (string | null)[] = [];
  if (safety) {
    const { safe, allowance, daysLeft } = safety;
    if (safe * 2 > allowance) mood = "Masih aman. Jajan dikit boleh.";
    else if (safe * 4 < allowance) mood = "Tinggal dikit. Pelan-pelan, ya.";
    if (safe >= COFFEE && safe * 4 >= allowance) others.push("Kopi 25 ribu? Masih masuk.");

    const { overdue, upcoming } = billsNow(ledger, today);
    const nearest = overdue.length ? undefined : upcoming[0];
    if (nearest) {
      const days = daysBetween(today, nearest.date);
      others.push(`${nearest.bill.name} ${days === 0 ? "hari ini" : days === 1 ? "besok" : `${days} hari lagi`}. Udah disisain, tenang.`);
    }
    if (daysLeft >= 3) others.push(`${daysLeft} hari lagi gajian. Kuat, yuk.`);
    else if (daysLeft === 1) others.push("Besok gajian. Akhirnya.");
  }

  const fits = (text: string | null): text is string => text !== null && text.length <= MAX_SPEECH;
  const [first, ...rest] = [isPayday ? "Gajian! Sisain dulu, baru jajan." : null, mood, spending].filter(fits);
  const pool = [...rest, ...others.filter(fits)];
  const start = Math.floor(seed * pool.length);
  return [...(first ? [first] : []), ...pool.slice(start), ...pool.slice(0, start)].slice(0, MAX_SPEECHES);
}
