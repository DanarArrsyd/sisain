"use client";

import { useState } from "react";
import { AmountInput, SelectInput } from "@/components/field";
import { RowText, rowClass } from "@/components/list-row";
import { MoneyText } from "@/components/money-text";
import { ErrorNotice, infoClass } from "@/components/notice";
import { accountLabel } from "@/domain/account-label";
import { cashAccounts, withdrawalSources } from "@/domain/entry-choices";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { EntryFrame, EntryScreen, useEntry } from "../entry-form";
import styles from "../entry-form.module.css";
import { RecordedScreen } from "../recorded-screen";

const presets = [
  { label: "100 rb", amount: 100_000 },
  { label: "300 rb", amount: 300_000 },
  { label: "500 rb", amount: 500_000 },
  { label: "1 jt", amount: 1_000_000 },
];

export function WithdrawalScreen() {
  return <EntryScreen>{(snapshot, restart) => <WithdrawalForm snapshot={snapshot} onRestart={restart} />}</EntryScreen>;
}

function WithdrawalForm({ snapshot, onRestart }: { snapshot: LedgerSnapshot; onRestart: () => void }) {
  const { accounts } = snapshot.ledger;
  const entry = useEntry(snapshot);
  const sources = withdrawalSources(accounts);
  const targets = cashAccounts(accounts);
  const [amount, setAmount] = useState(0);
  const [from, setFrom] = useState(sources[0] ?? "");
  const [to, setTo] = useState(targets[0] ?? "");
  const [fee, setFee] = useState(0);
  const draft = { kind: "withdrawal", amount, from, to, fee } as const;

  if (entry.saved?.kind === "withdrawal") {
    const { saved } = entry;
    return (
      <RecordedScreen
        snapshot={snapshot}
        text={`Tarik tunai ${formatRupiah(saved.amount)} dari ${saved.from}`}
        extra={saved.fee > 0 ? `Biaya admin ${formatRupiah(saved.fee)}` : undefined}
        queued={entry.queued}
        account={saved.to}
        onRestart={onRestart}
      />
    );
  }

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };
  const after = entry.after(draft);
  const dateProblem = entry.problem("date");

  return (
    <EntryFrame
      title="Tarik tunai"
      submit="Simpan tarik tunai"
      amount={amount}
      onAmount={change(setAmount)}
      presets={presets}
      entry={entry}
      source={{ name: from, balance: after.get(from) ?? 0 }}
      onSubmit={() => entry.save(draft)}
    >
      <div className={styles.field}>
        <SelectInput label="Dari" value={from} options={sources} onChange={change(setFrom)} />
      </div>
      {targets.length > 1 && (
        <div className={styles.field}>
          <SelectInput label="Ke" value={to} options={targets} onChange={change(setTo)} />
        </div>
      )}
      <div className={styles.field}>
        <AmountInput label="Biaya admin" hint="Kalau ada, dicatat sebagai pengeluaran." value={fee} onChange={change(setFee)} error={entry.problem("fee")} />
      </div>
      <h2 className={styles.heading}>Setelah ditarik</h2>
      <ul className={styles.balances}>
        {[from, to].map((name) => (
          <li key={name} className={`${rowClass} ${styles.balance}`}>
            <RowText title={accountLabel(name)} />
            <MoneyText amount={after.get(name) ?? 0} />
          </li>
        ))}
      </ul>
      <p className={`${infoClass} ${styles.info}`}>Uangnya hanya pindah tempat, jadi tidak dihitung sebagai pengeluaran.</p>
      {dateProblem && (
        <div className={styles.field}>
          <ErrorNotice>{dateProblem}</ErrorNotice>
        </div>
      )}
    </EntryFrame>
  );
}
