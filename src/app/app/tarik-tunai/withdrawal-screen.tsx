"use client";

import { RowText, rowClass } from "@/components/list-row";
import { MoneyText } from "@/components/money-text";
import { accountLabel } from "@/domain/account-label";
import { cashAccounts, withdrawalSources } from "@/domain/entry-choices";
import { formatRupiah } from "@/domain/money";
import { EntryScreen } from "../entry-form";
import styles from "../entry-form.module.css";
import { TransferForm } from "../transfer-form";

const presets = [
  { label: "100 rb", amount: 100_000 },
  { label: "300 rb", amount: 300_000 },
  { label: "500 rb", amount: 500_000 },
  { label: "1 jt", amount: 1_000_000 },
];

export function WithdrawalScreen() {
  return (
    <EntryScreen>
      {(snapshot, restart) => (
        <TransferForm
          kind="withdrawal"
          snapshot={snapshot}
          onRestart={restart}
          title="Tarik tunai"
          submit="Simpan tarik tunai"
          presets={presets}
          sources={withdrawalSources(snapshot.ledger.accounts)}
          targets={cashAccounts(snapshot.ledger.accounts)}
          hideSingleTarget
          feeHint="Kalau ada, dicatat sebagai pengeluaran."
          info="Uangnya hanya pindah tempat, jadi tidak dihitung sebagai pengeluaran."
          describe={({ amount, from }) => `Tarik tunai ${formatRupiah(amount)} dari ${from}`}
          summary={(from, to, after) => (
            <>
              <h2 className={styles.heading}>Setelah ditarik</h2>
              <ul className={styles.balances}>
                {[from, to].map((name) => (
                  <li key={name} className={`${rowClass} ${styles.balance}`}>
                    <RowText title={accountLabel(name)} />
                    <MoneyText amount={after.get(name) ?? 0} />
                  </li>
                ))}
              </ul>
            </>
          )}
        />
      )}
    </EntryScreen>
  );
}
