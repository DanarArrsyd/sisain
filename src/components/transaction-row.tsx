import type { Transaction } from "@/domain/ledger";
import { RowText, rowClass } from "./list-row";
import { MoneyText } from "./money-text";

const fallback = { income: "Uang masuk", expense: "Belanja", transfer: "Pindah", refund: "Refund", setAside: "Sisih", release: "Lepas" };

function describe({ kind, category, note, from, to, method, time }: Transaction) {
  const place = kind === "transfer" ? `${from} ke ${to}` : kind === "expense" ? (method ?? from) : to;
  // Belanja disebut kategorinya, dan yang lain disebut catatannya, seperti "Tarik tunai".
  const title = (kind === "expense" ? category : (note ?? category)) ?? fallback[kind];
  const extra = kind === "expense" ? note : null;
  return { title, detail: [extra, place, time?.replace(":", ".")].filter(Boolean).join(", ") };
}

export function TransactionRow({ transaction }: { transaction: Transaction }) {
  return (
    <li className={rowClass}>
      <RowText {...describe(transaction)} />
      <MoneyText amount={transaction.amount} kind={transaction.kind} />
    </li>
  );
}
