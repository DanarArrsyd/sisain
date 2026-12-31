import type { Ledger } from "./ledger.ts";
import { entryTransactions, type Entry, type EntryField } from "./new-entry.ts";

/** Catatan di HP yang belum terbukti ada di Sheet. Problem terisi kalau server menolaknya. */
export type QueuedEntry = { userId: string; entry: Entry; queuedAt: number; problem?: string };

export const isUnsent = ({ problem }: QueuedEntry) => problem === undefined;

/** Yang ID-nya sudah ada di Sheet tidak dihitung lagi. Yang ditolak juga tidak, sama seperti baris Sheet yang salah. */
export function withQueue(ledger: Ledger, queue: readonly QueuedEntry[]): { ledger: Ledger; pending: ReadonlySet<string> } {
  const sent = new Set(ledger.transactions.map(({ id }) => id));
  const transactions = queue.filter((item) => isUnsent(item) && !sent.has(item.entry.id)).flatMap(({ entry }) => entryTransactions(entry));
  return {
    ledger: transactions.length ? { ...ledger, transactions: [...ledger.transactions, ...transactions] } : ledger,
    pending: new Set(transactions.flatMap(({ id }) => id ?? [])),
  };
}

/** Alasan untuk catatan yang form-nya sudah ditutup. Sheet bisa berubah di antara mencatat dan mengirim. */
export function refusal(entry: Entry, field: EntryField, problem: string): string {
  if (field === "category" && entry.kind === "expense") return `Kategori "${entry.category}" tidak ada di tab Kategori.`;
  if (field === "from") {
    const names = entry.kind === "withdrawal" ? `"${entry.from}" atau "${entry.to}"` : `"${entry.from}"`;
    return `Akun ${names} tidak ada atau tipenya berubah di tab Akun.`;
  }
  return problem;
}
