import Link from "next/link";
import buttons from "@/components/button.module.css";
import { PocketScreen } from "@/components/pocket-screen";
import { SiSisa } from "@/components/si-sisa";
import { accountLabel } from "@/domain/account-label";
import { balances } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { todayIn } from "@/domain/date";
import { formatRupiah } from "@/domain/money";
import { safeToSpend } from "@/domain/safe-to-spend";
import styles from "./recorded-screen.module.css";

type Props = { snapshot: LedgerSnapshot; text: string; extra?: string; queued?: string; account: string; onRestart: () => void; restart?: string; /** Belanja mengurangi jatah hari ini, jadi sisanya yang ditampilkan. */ daily?: boolean };
type Result = { label: string; amount: number; isBad: boolean; note?: string };

/** Tanpa perkiraan gajian tidak ada jatah harian, jadi yang tampil tetap saldo akunnya. */
function resultOf({ ledger, timeZone }: LedgerSnapshot, account: string, daily: boolean): Result {
  const safety = daily ? safeToSpend(ledger, todayIn(timeZone, new Date())) : null;
  if (!safety) {
    const balance = balances(ledger.accounts, ledger.transactions).get(account) ?? 0;
    return { label: `Saldo ${accountLabel(account)}`, amount: balance, isBad: balance < 0 };
  }
  if (safety.free < 0) return { label: "Kurang sampai gajian", amount: -safety.free, isBad: true };
  if (safety.safe < 0) return { label: "Lewat dari jatah hari ini", amount: -safety.safe, isBad: true, note: "Jatah hari berikutnya ikut menyesuaikan." };
  return { label: "Masih aman hari ini", amount: safety.safe, isBad: false };
}

export function RecordedScreen({ snapshot, text, extra, queued, account, onRestart, restart = "Catat lagi", daily = false }: Props) {
  const result = resultOf(snapshot, account, daily);
  const amount = formatRupiah(result.amount);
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
            <p className={styles.label}>{result.label}</p>
            <p className={result.isBad ? `${size} ${styles.negative}` : size}>{amount}</p>
            {result.note && <p className={styles.note}>{result.note}</p>}
          </div>
          {!result.isBad && result.amount > 0 && (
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
