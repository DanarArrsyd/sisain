import { parseBillLink } from "./bills.ts";
import type { CheckContext } from "./check-transaction.ts";
import { formatDate } from "./date.ts";
import { FEE_CATEGORY, SALARY_CATEGORY, accountsFor, isMethod, type Method } from "./entry-choices.ts";
import { balanceChange, isLiquid, type Account, type Category, type Transaction } from "./ledger.ts";
import { formatRupiah } from "./money.ts";
import { checkEntry, feeId, tidyNote, type EntryField } from "./new-entry.ts";

type Moment = { amount: number; date: string; /** Null untuk baris Sheet yang jamnya kosong. */ time: string | null };
export type ExpenseEdit = Moment & { kind: "expense"; category: string; method: string; from: string; note: string | null };
export type IncomeEdit = Moment & { kind: "income"; category: string; to: string; note: string | null; /** Hanya berlaku untuk Gaji. */ startsPeriod: boolean };
export type TransferEdit = Moment & { kind: "transfer"; from: string; to: string; fee: number };
/** Isian form ubah untuk satu kejadian. Jenisnya tidak bisa diganti. */
export type EditDraft = ExpenseEdit | IncomeEdit | TransferEdit;

/** Seen adalah baris yang terakhir dilihat pengguna. Server menolak kalau isi Sheet sudah berbeda. */
export type DeleteRequest = { seen: Transaction[] };
export type EditRequest = DeleteRequest & { draft: EditDraft };

const MAX_ROWS = 100;
/** Hanya bentuknya. Isinya dibandingkan dengan Sheet dan tidak pernah ditulis. */
export const isEditRequest = (input: unknown): input is { seen: Transaction[]; draft?: unknown } => {
  const seen = (input as { seen?: unknown } | null)?.seen;
  return Array.isArray(seen) && seen.length > 0 && seen.length <= MAX_ROWS && seen.every((row) => typeof row?.id === "string" && row.id !== "");
};

/** Pembayaran tagihan boleh dihapus, karena lunas atau belumnya dihitung dari pembayaran yang ada. */
export const canDelete = (rows: readonly Transaction[]) => rows.every(({ id, link }) => id !== null && (link === null || parseBillLink(link) !== null));

function methodOf({ method }: Transaction, account: Account): string {
  if (isMethod(method) && accountsFor(method, [account]).length) return method;
  // Bank bisa QRIS atau Debit, jadi pengguna yang memilih.
  const guesses: Partial<Record<Account["type"], Method>> = { cash: "Cash", ewallet: "E-wallet" };
  return guesses[account.type] ?? "";
}

/** Null kalau form app tidak bisa mewakili kejadian ini tanpa kehilangan isinya. */
export function draftOf(rows: readonly Transaction[], accounts: readonly Account[]): EditDraft | null {
  const [main, fee, ...others] = rows;
  if (!main || others.length || rows.some(({ id, link }) => id === null || link !== null)) return null;
  const { amount, date, time, category, note } = main;
  const liquid = (name: string | null) => accounts.find((account) => account.name === name && isLiquid(account));
  const [from, to] = [liquid(main.from), liquid(main.to)];
  const moment = { amount, date, time };

  if (main.kind === "transfer" && from && to) {
    if (fee && (fee.kind !== "expense" || fee.category !== FEE_CATEGORY || fee.from !== main.from)) return null;
    return { ...moment, kind: "transfer", from: from.name, to: to.name, fee: fee?.amount ?? 0 };
  }
  if (fee || category === null) return null;
  if (main.kind === "expense" && from) return { ...moment, kind: "expense", category, method: methodOf(main, from), from: from.name, note };
  if (main.kind === "income" && to) return { ...moment, kind: "income", category, to: to.name, note, startsPeriod: main.startsPeriod };
  return null;
}

/** Baris setelah diubah. ID, grup, dan kolom yang tidak ada di form tetap. */
export function editedRows([main, fee]: readonly Transaction[], draft: EditDraft): Transaction[] {
  const { amount, date, time } = draft;
  const row: Transaction = { ...main!, amount, date, time };
  if (draft.kind !== "transfer") {
    const note = draft.note === main!.note ? draft.note : tidyNote(draft.note);
    return [draft.kind === "expense" ? { ...row, category: draft.category, method: draft.method, from: draft.from, note } : { ...row, category: draft.category, to: draft.to, note, startsPeriod: draft.category === SALARY_CATEGORY && draft.startsPeriod }];
  }
  const { from, to } = draft;
  if (draft.fee === 0) return [{ ...row, from, to, group: fee ? null : row.group }];
  const group = row.group ?? row.id;
  const oldFee: Transaction = fee ?? { ...row, id: feeId(row.id!), kind: "expense", to: null, category: FEE_CATEGORY, method: null, note: null };
  return [{ ...row, from, to, group }, { ...oldFee, amount: draft.fee, date, time: fee && time === main!.time ? fee.time : time, from, group }];
}

const SOME_ID = "00000000-0000-4000-8000-000000000000";
type EditCheck = { ok: true; draft: EditDraft; newCategory: Category | null } | { ok: false; field: EntryField; problem: string };

/** Aturannya sama dengan mencatat. ID diganti sementara, karena ID yang diketik di Sheet boleh berbentuk apa saja. */
export function checkEdit(rows: readonly Transaction[], input: unknown, context: CheckContext): EditCheck {
  const current = draftOf(rows, context.accounts);
  if (!current) return { ok: false, field: "entry", problem: "Transaksi ini hanya bisa diubah di Google Sheet." };
  const draft = input as EditDraft;
  if (typeof input !== "object" || input === null || draft.kind !== current.kind) return { ok: false, field: "entry", problem: "Perubahan tidak dikenal" };
  const note = "note" in draft && "note" in current && draft.note === current.note ? null : (draft as ExpenseEdit).note;
  const kind = draft.kind === "income" && draft.category === SALARY_CATEGORY ? "salary" : draft.kind;
  const checked = checkEntry({ ...draft, kind, nextPayday: null, note, id: SOME_ID, time: draft.time ?? "00:00" }, context);
  return checked.ok ? { ok: true, draft, newCategory: checked.newCategory } : checked;
}

/** Perubahan saldo tiap akun kalau kejadian ini dihapus. */
export function balanceEffects(rows: readonly Transaction[]): Map<string, number> {
  const names = new Set(rows.flatMap(({ from, to }) => [from, to]).filter((name) => name !== null));
  const effects = [...names].map((name) => [name, -rows.reduce((sum, row) => sum + balanceChange(row, name), 0)] as const);
  return new Map(effects.filter(([, amount]) => amount !== 0));
}

export type Difference = { label: string; sheet: string; mine: string };

/** Selain nominal, yang selalu ditampilkan sendiri. */
export function differences(sheet: EditDraft, mine: EditDraft): Difference[] {
  const fields: Record<string, (draft: EditDraft) => string | null | undefined> = {
    Kategori: (draft) => ("category" in draft ? draft.category : undefined),
    "Bayar pakai": (draft) => ("method" in draft ? draft.method : undefined),
    Dari: (draft) => ("from" in draft ? draft.from : undefined),
    Ke: (draft) => ("to" in draft ? draft.to : undefined),
    "Biaya admin": (draft) => ("fee" in draft ? formatRupiah(draft.fee) : undefined),
    "Mulai periode": (draft) => ("startsPeriod" in draft && draft.category === SALARY_CATEGORY ? (draft.startsPeriod ? "ya" : "tidak") : undefined),
    Tanggal: ({ date }) => formatDate(date),
    Jam: ({ time }) => time?.replace(":", "."),
    Catatan: (draft) => ("note" in draft ? tidyNote(draft.note) : undefined),
  };
  return Object.entries(fields).flatMap(([label, read]) => {
    const [a, b] = [read(sheet) || "kosong", read(mine) || "kosong"];
    return a === b ? [] : [{ label, sheet: a, mine: b }];
  });
}
