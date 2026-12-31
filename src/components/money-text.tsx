import { formatRupiah } from "@/domain/money";
import type { TransactionKind } from "@/domain/ledger";
import styles from "./money-text.module.css";

const looks: Record<TransactionKind, { sign: string; tone: "out" | "in" | "move" }> = {
  expense: { sign: "-", tone: "out" },
  income: { sign: "+", tone: "in" },
  refund: { sign: "+", tone: "in" },
  transfer: { sign: "", tone: "move" },
  setAside: { sign: "", tone: "move" },
  release: { sign: "", tone: "move" },
};

/**
 * Satu-satunya tempat yang menentukan warna dan tanda nominal. Tanpa jenis berarti saldo, jadi netral.
 * Side adalah posisi akun yang sedang dipilih, karena Pindah baru punya arah kalau dilihat dari satu akun.
 */
export function MoneyText({ amount, kind, side }: { amount: number; kind?: TransactionKind; side?: "from" | "to" }) {
  const look = kind && looks[kind];
  const sign = kind === "transfer" && side ? (side === "from" ? "-" : "+") : look?.sign;
  return (
    <span className={`${styles.amount} ${look ? styles[look.tone] : ""}`}>
      {sign}
      {formatRupiah(amount)}
    </span>
  );
}
