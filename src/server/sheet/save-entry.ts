import "server-only";
import { parseBillLink } from "@/domain/bills";
import { balances } from "@/domain/ledger";
import type { SaveReply } from "@/domain/ledger-reply";
import { checkEntry, feeId, sameTransactions, type Entry, type EntryField } from "@/domain/new-entry";
import type { SessionUser } from "@/server/auth/session";
import { currentPeriod } from "@/domain/period";
import { changeLedger, type Current } from "./change-ledger";
import { entryRequests } from "./entry-requests";
import { paydayRequests } from "./meta-rows";

export function saveEntry(user: SessionUser, input: unknown): Promise<SaveReply<EntryField>> {
  return changeLedger<EntryField>(user, (current) => {
    const { tables, ledger, today } = current;
    const checked = checkEntry(input, { today, accounts: ledger.accounts, categories: ledger.categories, bills: ledger.bills });
    if (!checked.ok) return { invalid: checked.field, problem: checked.problem };
    const { transactions, newCategory } = checked;

    const id = transactions[0]!.id!;
    const existing = findRows(current, id);
    if (existing.found) return sameTransactions(existing.transactions, transactions) ? "unchanged" : { error: "conflict" };

    // Diperiksa setelah ID, supaya kiriman ulang yang sudah tersimpan tidak dianggap basi.
    const entry = input as Entry;
    if (entry.kind === "adjustment" && balances(ledger.accounts, ledger.transactions).get(entry.account) !== entry.expected) {
      return { invalid: "amount", problem: "Saldonya baru saja berubah. Periksa selisihnya lagi." };
    }
    if (entry.kind === "bill") {
      const { recurring } = ledger.bills.find((bill) => bill.id === entry.bill)!;
      // Dari baris mentah, supaya pembayaran yang barisnya perlu dicek tidak dicatat dua kali.
      const isPaid = tables.transactions.rows.some(({ kaitan }) => {
        const paid = parseBillLink(kaitan === undefined ? null : String(kaitan).trim());
        return paid?.id === entry.bill && (!recurring || paid.month === entry.month);
      });
      if (isPaid) return { invalid: "entry", problem: "Tagihan ini sudah punya pembayaran di Sheet." };
    }
    // Gaji lama yang baru dicatat tidak boleh mengubah perkiraan periode yang sedang berjalan.
    const isLatest = entry.kind === "salary" && entry.date >= currentPeriod(ledger, today).from;
    const nextPayday = isLatest ? (entry.nextPayday ?? ledger.nextPayday) : ledger.nextPayday;
    return {
      requests: [...entryRequests(tables, transactions, newCategory), ...(nextPayday === null ? [] : paydayRequests(tables.meta, nextPayday))],
      ledger: {
        ...ledger,
        nextPayday,
        transactions: [...ledger.transactions, ...transactions],
        categories: newCategory ? [...ledger.categories, newCategory] : ledger.categories,
      },
      isWritten: (after) => sameTransactions(findRows(after, id).transactions, transactions) && (!isLatest || after.ledger.nextPayday === nextPayday),
    };
  });
}

/** Dicari di baris mentah juga, supaya baris yang sudah diubah menjadi salah di Sheet tidak ditulis dobel. */
function findRows({ tables, ledger }: Current, id: string) {
  const belongs = (value: unknown) => value === id || value === feeId(id);
  return {
    found: tables.transactions.rows.some((row) => belongs(row.id)),
    transactions: ledger.transactions.filter((entry) => belongs(entry.id)),
  };
}
