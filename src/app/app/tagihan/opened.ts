import type { Bill } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";

/** Hanya di memori. Terikat ke spreadsheet, jadi tidak pernah terbaca untuk akun lain. */
let opened: { spreadsheetId: string; id: string } | null = null;

export function openBill({ spreadsheetId }: LedgerSnapshot, id: string) {
  opened = { spreadsheetId, id };
}

export const openedBill = ({ spreadsheetId, ledger }: LedgerSnapshot): Bill | undefined =>
  opened?.spreadsheetId === spreadsheetId ? ledger.bills.find(({ id }) => id === opened!.id) : undefined;
