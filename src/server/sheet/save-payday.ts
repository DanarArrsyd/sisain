import "server-only";
import { isDate } from "@/domain/date";
import type { SaveReply } from "@/domain/ledger-reply";
import type { SessionUser } from "@/server/auth/session";
import { changeLedger } from "./change-ledger";
import { paydayRequests } from "./meta-rows";

export function savePayday(user: SessionUser, input: unknown): Promise<SaveReply<"payday">> {
  const date = (input as { date?: unknown } | null)?.date;
  return changeLedger<"payday">(user, ({ tables, ledger, today }) => {
    if (!isDate(date) || date < today) return { invalid: "payday", problem: "Pilih hari ini atau tanggal sesudahnya." };
    if (ledger.nextPayday === date) return "unchanged";
    return { requests: paydayRequests(tables.meta, date), ledger: { ...ledger, nextPayday: date }, isWritten: (after) => after.ledger.nextPayday === date };
  });
}
