import "server-only";
import { randomUUID } from "node:crypto";
import type { SaveReply } from "@/domain/ledger-reply";
import { checkNewAccount, type NewAccountField } from "@/domain/new-account";
import type { SessionUser } from "@/server/auth/session";
import { accountsRequest, hasAccount, takenNames, toAccountRow, withAccount } from "./account-rows";
import { changeLedger } from "./change-ledger";
import { parseLedger } from "./parse-ledger";

export function saveAccount(user: SessionUser, input: unknown): Promise<SaveReply<NewAccountField>> {
  return changeLedger<NewAccountField>(user, ({ tables, today }) => {
    const shape = checkNewAccount(input, []);
    if (!shape.ok) return { invalid: shape.field, problem: shape.problem };
    const { account } = shape;
    if (hasAccount(tables.accounts, account, today)) return "unchanged";
    const checked = checkNewAccount(input, takenNames(tables.accounts));
    if (!checked.ok) return { invalid: checked.field, problem: checked.problem };

    return {
      requests: [accountsRequest(tables.accounts, [toAccountRow(account)], today)],
      // Dihitung ulang, karena baris yang tadinya menyebut akun tak dikenal bisa menjadi benar.
      ledger: parseLedger({ ...tables, accounts: withAccount(tables.accounts, account, today) }, today, randomUUID).ledger,
      isWritten: (after) => hasAccount(after.tables.accounts, account, today),
    };
  });
}
