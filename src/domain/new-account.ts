import type { AccountType } from "./ledger.ts";
import { isBalance } from "./money.ts";

/** Paylater menyusul di tahap 3 bersama jadwal cicilannya. */
export const newAccountTypes = ["bank", "ewallet", "cash"] as const satisfies AccountType[];
export type NewAccount = { name: string; type: (typeof newAccountTypes)[number]; balance: number; /** Masuk ke Aman dipakai hari ini. */ counted: boolean };
export type NewAccountField = keyof NewAccount;
type Result = { ok: true; account: NewAccount } | { ok: false; field: NewAccountField; problem: string };

export const MAX_NAME = 40;
export const tidyName = (name: unknown) => (typeof name === "string" ? name.replace(/\s+/g, " ").trim() : "");
/** Nama adalah pengenal akun di Sheet, jadi yang hanya beda huruf besar kecil dianggap sama. */
export const sameName = (a: string, b: string) => a.toLocaleLowerCase("id") === b.toLocaleLowerCase("id");

export function checkNewAccount(input: unknown, taken: readonly string[]): Result {
  const { name: rawName, type, balance, counted = true } = (input ?? {}) as Record<string, unknown>;
  const name = tidyName(rawName);
  const fail = (field: NewAccountField, problem: string): Result => ({ ok: false, field, problem });
  if (!isBalance(balance)) return fail("balance", "Isi saldo dengan angka bulat, atau Rp0.");
  if (!newAccountTypes.some((option) => option === type)) return fail("type", "Pilih jenis akun.");
  if (typeof counted !== "boolean") return fail("counted", "Pilihan ikut dihitung tidak dikenal.");
  if (!name) return fail("name", "Isi nama akun.");
  if (name.length > MAX_NAME) return fail("name", `Nama akun paling panjang ${MAX_NAME} huruf.`);
  if (taken.some((other) => sameName(other, name))) return fail("name", "Nama ini sudah dipakai akun lain.");
  return { ok: true, account: { name, type: type as NewAccount["type"], balance, counted } };
}
