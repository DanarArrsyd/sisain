"use client";

import { isLiquid } from "@/domain/ledger";
import { useSavedLedger } from "@/offline/use-ledger";

/** Dari data yang sudah ada di HP, supaya menu ini tidak perlu membaca Sheet. */
export function AccountCount({ className }: { className?: string }) {
  const snapshot = useSavedLedger();
  return snapshot && <span className={className}>{snapshot.ledger.accounts.filter(isLiquid).length} akun</span>;
}
