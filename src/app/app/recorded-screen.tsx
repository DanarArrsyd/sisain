import Link from "next/link";
import buttons from "@/components/button.module.css";
import { PocketScreen } from "@/components/pocket-screen";
import { SiSisa } from "@/components/si-sisa";
import { accountLabel } from "@/domain/account-label";
import { balances } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import styles from "./recorded-screen.module.css";

type Props = { snapshot: LedgerSnapshot; text: string; extra?: string; queued?: string; account: string; onRestart: () => void; restart?: string };

/** Sampai "Aman dipakai" ada di tahap 3, angkanya sisa saldo akun yang dipakai. */
export function RecordedScreen({ snapshot, text, extra, queued, account, onRestart, restart = "Catat lagi" }: Props) {
  const balance = balances(snapshot.ledger.accounts, snapshot.ledger.transactions).get(account) ?? 0;
  const amount = formatRupiah(balance);
  const size = amount.length <= 12 ? styles.amount : styles.longAmount;
  return (
    <PocketScreen
      variant="fill"
      top={
        <>
          <div role="status">
            <div className={styles.message}>
              <h1 className={styles.title}>Tercatat!</h1>
              <p className={styles.text}>{text}</p>
              {extra && <p className={styles.text}>{extra}</p>}
              {queued && <p className={styles.queued}>{queued}</p>}
            </div>
            <p className={styles.label}>Saldo {accountLabel(account)}</p>
            <p className={balance < 0 ? `${size} ${styles.negative}` : size}>{amount}</p>
          </div>
          {balance > 0 && (
            <div className={styles.stage}>
              <div className={styles.mascot}>
                <SiSisa size={230} />
              </div>
              <span className={styles.coin} />
            </div>
          )}
        </>
      }
    >
      <div className={styles.actions}>
        <button className={buttons.neutral} type="button" onClick={onRestart}>
          {restart}
        </button>
        <Link className={buttons.primary} href="/app">
          Ke Beranda
        </Link>
      </div>
    </PocketScreen>
  );
}
