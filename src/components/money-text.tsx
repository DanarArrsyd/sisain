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

/** Satu-satunya tempat yang menentukan warna dan tanda nominal. Tanpa jenis berarti saldo, jadi netral. */
export function MoneyText({ amount, kind }: { amount: number; kind?: TransactionKind }) {
  const look = kind && looks[kind];
  return (
    <span className={`${styles.amount} ${look ? styles[look.tone] : ""}`}>
      {look?.sign}
      {formatRupiah(amount)}
    </span>
  );
}
