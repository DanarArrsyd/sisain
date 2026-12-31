import type { Transaction } from "@/domain/ledger";
import { RowText, rowClass } from "./list-row";
import { MoneyText } from "./money-text";
import styles from "./transaction-row.module.css";

const fallback = { income: "Uang masuk", expense: "Belanja", transfer: "Pindah", refund: "Refund", setAside: "Sisih", release: "Lepas" };

function describe({ kind, category, note, from, to, method, time }: Transaction) {
  const place = kind === "transfer" ? `${from} ke ${to}` : kind === "expense" ? (method ?? from) : to;
  // Belanja disebut kategorinya, dan yang lain disebut catatannya, seperti "Tarik tunai".
  const title = (kind === "expense" ? category : (note ?? category)) ?? fallback[kind];
  const extra = kind === "expense" ? note : null;
  return { title, detail: [extra, place, time?.replace(":", ".")].filter(Boolean).join(", ") };
}

export function TransactionRow({ transaction, pending }: { transaction: Transaction; pending: boolean }) {
  return (
    <li className={rowClass}>
      <RowText {...describe(transaction)} />
      <span className={styles.amount}>
        <MoneyText amount={transaction.amount} kind={transaction.kind} />
        {pending && <span className={styles.pending}>Belum terkirim</span>}
      </span>
    </li>
  );
}
