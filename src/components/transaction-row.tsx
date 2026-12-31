import { transactionTitle, type HistoryEvent } from "@/domain/history";
import type { Transaction } from "@/domain/ledger";
import { formatRupiah } from "@/domain/money";
import { RowText, rowClass } from "./list-row";
import { MoneyText } from "./money-text";
import styles from "./transaction-row.module.css";

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function describe([main, ...others]: readonly [Transaction, ...Transaction[]]): string {
  const { kind, note, from, to, method, time } = main;
  const place = kind === "transfer" ? `${from} ke ${to}` : kind === "expense" ? (method ?? from) : to;
  const extra = kind === "expense" ? note : null;
  const rest = others.map((row) => `${lowerFirst(transactionTitle(row))} ${formatRupiah(row.amount)}`);
  return [extra, place, ...rest, time?.replace(":", ".")].filter(Boolean).join(", ");
}

type Props = { event: HistoryEvent; pending: ReadonlySet<string>; /** Akun yang sedang dipilih di Riwayat. */ account?: string | null };

/** Satu kejadian. Baris Sheet dengan grup yang sama, misalnya biaya admin, disebut di keterangannya. */
export function TransactionRow({ event: { rows, balance }, pending, account = null }: Props) {
  const main = rows[0]!;
  return (
    <li className={rowClass}>
      <RowText title={transactionTitle(main)} detail={describe([main, ...rows.slice(1)])} />
      <span className={styles.amount}>
        <MoneyText amount={main.amount} kind={main.kind} side={account === null ? undefined : main.from === account ? "from" : "to"} />
        {balance !== null && <span className={styles.note}>Saldo {formatRupiah(balance)}</span>}
        {rows.some(({ id }) => id !== null && pending.has(id)) && <span className={styles.note}>Belum terkirim</span>}
      </span>
    </li>
  );
}
