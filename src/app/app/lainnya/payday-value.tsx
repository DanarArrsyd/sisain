"use client";

import { formatDate } from "@/domain/date";
import { useSavedLedger } from "@/offline/use-ledger";

/** Dari data yang sudah ada di HP, sama seperti jumlah akun. */
export function PaydayValue({ className }: { className?: string }) {
  const snapshot = useSavedLedger();
  if (!snapshot) return null;
  const { nextPayday } = snapshot.ledger;
  return <span className={className}>{nextPayday ? formatDate(nextPayday).replace(/ \d{4}$/, "") : "Belum diisi"}</span>;
}
