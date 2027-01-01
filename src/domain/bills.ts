import { daysBetween, formatShortDate, isDate, monthOf, monthRange, shiftDay, shiftMonth } from "./date.ts";
import { BILL_CATEGORY } from "./entry-choices.ts";
import type { Bill, Category, Ledger, Transaction } from "./ledger.ts";
import { MAX_AMOUNT, isBalance } from "./money.ts";
import { MAX_NAME, tidyName } from "./new-account.ts";
import { isId } from "./new-entry.ts";
import { currentPeriod } from "./period.ts";

export const billLink = (id: string, month: string) => `tagihan:${id}:${month}`;

export function parseBillLink(link: string | null): { id: string; month: string } | null {
  const match = /^tagihan:(.+):(\d{4}-\d{2})$/.exec(link ?? "");
  return match && { id: match[1]!, month: match[2]! };
}

/** Tanggal yang tidak ada di bulan itu menjadi akhir bulan. */
export function dueInMonth(day: number, month: string): string {
  const end = monthRange(month).to;
  const date = `${month}-${String(day).padStart(2, "0")}`;
  return date < end ? date : end;
}

export function firstDue(day: number, today: string): string {
  const due = dueInMonth(day, monthOf(today));
  return due >= today ? due : dueInMonth(day, shiftMonth(monthOf(today), 1));
}

const dueOf = (bill: Bill, month: string) => (bill.recurring && month !== monthOf(bill.dueDate) ? dueInMonth(bill.day, month) : bill.dueDate);

/** Month dari HP, jadi bentuknya ikut diperiksa. */
export const isDueMonth = ({ dueDate, recurring }: Bill, month: unknown): boolean =>
  isDate(`${month}-01`) && (recurring ? (month as string) >= monthOf(dueDate) : month === monthOf(dueDate));

/** Tagihan sekali bayar tetap lunas walaupun tanggalnya diganti ke bulan lain. */
export const isPaid = ({ id, recurring }: Bill, month: string, transactions: readonly Pick<Transaction, "link">[]): boolean =>
  transactions.some(({ link }) => {
    const paid = parseBillLink(link);
    return paid?.id === id && (!recurring || paid.month === month);
  });

/** Satu bulan dari satu tagihan. */
export type Due = { bill: Bill; month: string; date: string };
export type Settled = { bill: Bill; amount: number; id: string | null };
export type BillsNow = { overdue: Due[]; upcoming: Due[]; /** Yang sudah lewat dan yang jatuh sebelum batas. */ total: number; settled: Settled[]; /** Tagihan yang tidak muncul di bagian lain. */ later: Due[] };

export function billsNow({ accounts, transactions, bills, nextPayday }: Pick<Ledger, "accounts" | "transactions" | "bills" | "nextPayday">, today: string): BillsNow {
  const tomorrow = shiftDay(today, 1);
  const payday = nextPayday ?? shiftDay(monthRange(monthOf(today)).to, 1);
  // Yang jatuh tempo hari ini tetap harus dibayar, walaupun gajiannya hari ini atau sudah lewat.
  const limit = payday > tomorrow ? payday : tomorrow;
  const opening = accounts.reduce((first, { openingDate }) => (openingDate < first ? openingDate : first), today);
  const isCounted = (date: string) => date < limit;
  const active = bills.filter((bill) => bill.active);

  const counted: Due[] = [];
  const next: Due[] = [];
  for (const bill of active) {
    // Uang yang keluar sebelum saldo awal sudah termasuk di saldo itu.
    let month = bill.recurring && bill.dueDate < opening ? monthOf(opening) : monthOf(bill.dueDate);
    for (; ; month = shiftMonth(month, 1)) {
      const date = dueOf(bill, month);
      if (date >= opening && !isPaid(bill, month, transactions)) {
        if (!isCounted(date)) {
          next.push({ bill, month, date });
          break;
        }
        counted.push({ bill, month, date });
      }
      if (!bill.recurring) break;
    }
  }

  const { from } = currentPeriod({ accounts, transactions }, today);
  const settled = transactions
    .filter(({ date }) => date >= from)
    .flatMap(({ id, link, amount }) => {
      const bill = bills.find((item) => item.id === parseBillLink(link)?.id);
      return bill ? [{ bill, amount, id }] : [];
    })
    .reverse();

  const byDate = (a: Due, b: Due) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  counted.sort(byDate);
  const shown = new Set([...counted, ...settled].map(({ bill }) => bill.id));
  return {
    overdue: counted.filter(({ date }) => date < today),
    upcoming: counted.filter(({ date }) => date >= today),
    total: counted.reduce((sum, { bill }) => sum + bill.amount, 0),
    settled,
    later: next.filter(({ bill }) => !shown.has(bill.id)).sort(byDate),
  };
}

export function dueLabel(date: string, today: string): string {
  const days = daysBetween(today, date);
  if (days < 0) return `Lewat ${-days} hari`;
  return `${formatShortDate(date)}, ${days === 0 ? "hari ini" : days === 1 ? "besok" : `${days} hari lagi`}`;
}

/** Day untuk yang berulang, DueDate untuk yang sekali bayar. */
type Fields = { name: string; amount: number; category: string; day: number | null; dueDate: string | null };
export type NewBill = Fields & { id: string; recurring: boolean };
export type BillDraft = Fields & { active: boolean };
/** Seen adalah tagihan yang terakhir dilihat pengguna. Server menolak kalau isi Sheet sudah berbeda. */
export type BillEditRequest = { seen: Bill; draft: BillDraft };
export type BillField = "bill" | "name" | "amount" | "category" | "day" | "dueDate";
type Problem = { ok: false; field: BillField; problem: string };
type Checked = { ok: true; bill: Bill } | Problem;
type Context = { today: string; categories: readonly Category[] };

const fail = (field: BillField, problem: string): Problem => ({ ok: false, field, problem });

function checkFields(fields: Fields, recurring: boolean, { categories }: Context): Problem | null {
  const { amount, category, day } = fields;
  if (!isBalance(amount) || amount === 0) return fail("amount", amount > MAX_AMOUNT ? "Nominal terlalu besar." : "Isi nominal lebih dari Rp0.");
  const name = tidyName(fields.name);
  if (!name) return fail("name", "Isi nama tagihan.");
  if (name.length > MAX_NAME) return fail("name", `Nama tagihan paling panjang ${MAX_NAME} huruf.`);
  if (category !== BILL_CATEGORY && !categories.some((item) => item.name === category && item.direction === "out")) return fail("category", "Pilih kategori.");
  if (recurring && !(Number.isInteger(day) && day! >= 1 && day! <= 31)) return fail("day", "Isi tanggal 1 sampai 31.");
  if (!recurring && !isDate(fields.dueDate)) return fail("dueDate", "Isi tanggal jatuh tempo.");
  return null;
}

const PAST = "Pilih hari ini atau tanggal sesudahnya.";

export function addedBill({ id, name, amount, category, recurring, day, dueDate }: NewBill, today: string): Bill {
  const first = recurring ? firstDue(day!, today) : dueDate!;
  return { id, name: tidyName(name), amount, category, dueDate: first, day: recurring ? day! : Number(first.slice(8)), recurring, active: true };
}

/** Dipakai di form dan sekali lagi di server terhadap isi Sheet yang baru dibaca. */
export function checkNewBill(input: unknown, context: Context): Checked {
  const bill = input as NewBill;
  if (typeof input !== "object" || input === null || !isId(bill.id) || typeof bill.recurring !== "boolean") return fail("bill", "Tagihan tidak dikenal");
  const problem = checkFields(bill, bill.recurring, context);
  if (problem) return problem;
  if (!bill.recurring && bill.dueDate! < context.today) return fail("dueDate", PAST);
  return { ok: true, bill: addedBill(bill, context.today) };
}

/** Bulan pertamanya tetap, supaya bulan yang sudah dibayar tidak ditagih lagi. */
export function editedBill(bill: Bill, { name, amount, category, day, dueDate, active }: BillDraft): Bill {
  const first = bill.recurring ? dueInMonth(day!, monthOf(bill.dueDate)) : dueDate!;
  return { ...bill, name: name === bill.name ? name : tidyName(name), amount, category, dueDate: first, day: bill.recurring ? day! : Number(first.slice(8)), active };
}

export function checkBillEdit(bill: Bill, input: unknown, context: Context): Checked {
  const draft = input as BillDraft;
  if (typeof input !== "object" || input === null || typeof draft.active !== "boolean") return fail("bill", "Perubahan tidak dikenal");
  // Menghentikan tidak mengubah isi lain, jadi nama atau kategori lama yang tidak lazim tidak boleh menghalanginya.
  if (!draft.active) return { ok: true, bill: { ...bill, active: false } };
  const problem = checkFields(draft, bill.recurring, context);
  if (problem) return problem;
  if (!bill.recurring && draft.dueDate !== bill.dueDate && draft.dueDate! < context.today) return fail("dueDate", PAST);
  return { ok: true, bill: editedBill(bill, draft) };
}

const fields = ["id", "name", "amount", "category", "dueDate", "day", "recurring", "active"] as const satisfies (keyof Bill)[];
export const sameBill = (a: Bill, b: Bill): boolean => fields.every((name) => a[name] === b[name]);
