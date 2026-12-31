import type { InitialBalance } from "../../domain/initial-balance.ts";
import { accountsRequest } from "./account-rows.ts";
import { firstAccounts, metaKeys, tabs } from "./schema.ts";
import { toRow, type Table } from "./table.ts";

/** Permintaan untuk satu batch. Null berarti saldo awal sudah ada dengan isi yang berbeda. */
export function initialBalanceRequests(accounts: Table, meta: Table, input: InitialBalance, today: string): object[] | null {
  const requests: object[] = [];

  const wanted = [
    { ...firstAccounts.bank, amount: input.bank },
    { ...firstAccounts.cash, amount: input.cash },
  ];
  const missing = [];
  for (const account of wanted) {
    const existing = accounts.rows.find((row) => row.nama === account.nama);
    if (!existing) missing.push(account);
    else if (existing.tipe !== account.tipe || existing.saldo_awal !== account.amount) return null;
  }
  if (missing.length) {
    requests.push(accountsRequest(accounts, missing, today));
  }

  if (input.nextPayday) {
    const row = toRow(meta.columns, { kunci: metaKeys.nextPayday, nilai: input.nextPayday });
    const existing = meta.rows.find(({ kunci }) => kunci === metaKeys.nextPayday);
    if (!existing) {
      requests.push({ appendCells: { sheetId: tabs.meta.sheetId, rows: [row], fields: "userEnteredValue" } });
    } else if (existing.nilai !== input.nextPayday) {
      requests.push({
        updateCells: {
          start: { sheetId: tabs.meta.sheetId, rowIndex: existing.rowIndex, columnIndex: 0 },
          rows: [row],
          fields: "userEnteredValue",
        },
      });
    }
  }
  return requests;
}
