import "server-only";
import { canDelete, checkEdit, editedRows, isEditRequest } from "@/domain/edit-entry";
import { groupEvents } from "@/domain/history";
import type { Transaction } from "@/domain/ledger";
import type { Mismatch, SaveReply } from "@/domain/ledger-reply";
import { sameTransactions, type EntryField } from "@/domain/new-entry";
import type { SessionUser } from "@/server/auth/session";
import { changeLedger, type Current } from "./change-ledger";
import { deleteRequests, editRequests } from "./edit-requests";

const unknownRequest = { invalid: "entry", problem: "Perubahan tidak dikenal" } as const;

/** Kejadian yang dilihat pengguna, dicari lagi berdasarkan ID di isi Sheet yang baru dibaca. */
function find({ ledger, rowIndexes }: Current, seen: readonly Transaction[]): { rows: Transaction[] } | { mismatch: Mismatch } {
  const ids = new Set(seen.map(({ id }) => id));
  const rows = groupEvents(ledger.transactions).find((event) => event.some(({ id }) => ids.has(id)));
  if (rows) return { rows };
  return { mismatch: [...ids].some((id) => rowIndexes.has(id!)) ? "broken" : "missing" };
}

/** ID lain yang tadinya ada harus tetap ada. Kalau tidak, bisa jadi baris yang salah yang terhapus. */
const keepsOthers = (before: Current, after: Current, touched: readonly Transaction[]) => {
  const ids = new Set(touched.map(({ id }) => id));
  return [...before.rowIndexes.keys()].every((id) => ids.has(id) || after.rowIndexes.has(id));
};

export async function editEntry(user: SessionUser, input: unknown): Promise<SaveReply<EntryField>> {
  if (!isEditRequest(input)) return unknownRequest;
  const { seen, draft: wanted } = input;
  return changeLedger<EntryField>(user, (current) => {
    const { tables, ledger, rowIndexes, today } = current;
    const found = find(current, seen);
    if ("mismatch" in found) return found;
    const { rows } = found;

    const context = { today, accounts: ledger.accounts, categories: ledger.categories };
    const checked = checkEdit(rows, wanted, context);
    // Kiriman ulang yang jawabannya hilang: isinya sudah sesuai, jadi tidak ditulis lagi.
    if (checked.ok && sameTransactions(rows, editedRows(rows, checked.draft))) return "unchanged";
    if (!sameTransactions(rows, seen)) return { mismatch: "different" };
    if (!checked.ok) return { invalid: checked.field, problem: checked.problem };

    const after = editedRows(rows, checked.draft);
    if (after.some(({ id }) => rowIndexes.has(id!) && !rows.some((row) => row.id === id))) {
      return { invalid: "fee", problem: "Baris biaya admin transaksi ini sudah ada di Sheet. Ubah langsung di Google Sheet." };
    }
    return {
      requests: editRequests(tables, rowIndexes, rows, after, checked.newCategory),
      ledger: null,
      isWritten: (next) => {
        const ids = new Set([...rows, ...after].map(({ id }) => id));
        return sameTransactions(next.ledger.transactions.filter(({ id }) => ids.has(id)), after) && keepsOthers(current, next, rows);
      },
    };
  });
}

export async function deleteEntry(user: SessionUser, input: unknown): Promise<SaveReply<EntryField>> {
  if (!isEditRequest(input)) return unknownRequest;
  const { seen } = input;
  return changeLedger<EntryField>(user, (current) => {
    const found = find(current, seen);
    // Sudah tidak ada, entah dari kiriman sebelumnya atau dihapus di Sheet. Hasilnya sama dengan yang diminta.
    if ("mismatch" in found) return found.mismatch === "missing" ? "unchanged" : found;
    const { rows } = found;
    if (!sameTransactions(rows, seen)) return { mismatch: "different" };
    if (!canDelete(rows)) return { invalid: "entry", problem: "Transaksi ini hanya bisa dihapus di Google Sheet." };
    return {
      requests: deleteRequests(rows.map(({ id }) => current.rowIndexes.get(id!)!)),
      ledger: null,
      isWritten: (next) => rows.every(({ id }) => !next.rowIndexes.has(id!)) && keepsOthers(current, next, rows),
    };
  });
}
