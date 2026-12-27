import { isDate } from "./date.ts";
import { isBalance } from "./money.ts";

export type InitialBalance = { bank: number; cash: number; nextPayday: string | null };
export type InitialBalanceField = keyof InitialBalance;
type Result = { ok: true; value: InitialBalance } | { ok: false; field: InitialBalanceField };

export function checkInitialBalance(input: unknown, today: string): Result {
  const { bank, cash, nextPayday } = (input ?? {}) as Record<string, unknown>;
  if (!isBalance(bank)) return { ok: false, field: "bank" };
  if (!isBalance(cash)) return { ok: false, field: "cash" };
  if (nextPayday !== null && !(isDate(nextPayday) && nextPayday >= today)) return { ok: false, field: "nextPayday" };
  return { ok: true, value: { bank, cash, nextPayday } };
}
