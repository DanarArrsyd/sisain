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

/** Sebutan singkat satu catatan, untuk daftar yang belum bisa membaca barisnya dari Sheet. */
export function describeEntry(entry: Entry): { name: string; place: string } {
  switch (entry.kind) {
    case "expense":
      return { name: entry.category, place: entry.from };
    case "income":
      return { name: entry.category, place: entry.to };
    case "salary":
      return { name: "Gaji", place: entry.to };
    case "adjustment":
      return { name: "Cocokkan saldo", place: entry.account };
    case "bill":
      return { name: "Bayar tagihan", place: entry.from };
    default:
      return { name: entry.kind === "withdrawal" ? "Tarik tunai" : "Pindah", place: `${entry.from} ke ${entry.to}` };
  }
}

/** Alasan untuk catatan yang form-nya sudah ditutup. Sheet bisa berubah di antara mencatat dan mengirim. */
export function refusal(entry: Entry, field: EntryField, problem: string): string {
  if (field === "category" && "category" in entry) return `Kategori "${entry.category}" tidak ada di tab Kategori.`;
  if (field === "from" || field === "to") {
    const names = [...new Set(["from" in entry ? entry.from : null, "to" in entry ? entry.to : null, "account" in entry ? entry.account : null].filter((name) => name !== null))];
    return `Akun ${names.map((name) => `"${name}"`).join(" atau ")} tidak ada atau tipenya berubah di tab Akun.`;
  }
  return problem;
}
