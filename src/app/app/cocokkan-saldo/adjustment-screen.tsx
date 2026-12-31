"use client";

import { useState } from "react";
import { SelectInput } from "@/components/field";
import { RowText, rowClass } from "@/components/list-row";
import { MoneyText } from "@/components/money-text";
import { ErrorNotice, infoClass } from "@/components/notice";
import { accountLabel } from "@/domain/account-label";
import { cashAccounts, liquidAccounts } from "@/domain/entry-choices";
import { balances } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { balanceGap } from "@/domain/new-entry";
import { formatRupiah } from "@/domain/money";
import { submitOnline } from "@/offline/use-ledger";
import { EntryFrame, EntryScreen, useEntry } from "../entry-form";
import styles from "../entry-form.module.css";
import { RecordedScreen } from "../recorded-screen";

export function AdjustmentScreen() {
  return <EntryScreen>{(snapshot, restart) => <AdjustmentForm snapshot={snapshot} onRestart={restart} />}</EntryScreen>;
}

function AdjustmentForm({ snapshot, onRestart }: { snapshot: LedgerSnapshot; onRestart: () => void }) {
  const { accounts, transactions } = snapshot.ledger;
  const entry = useEntry(snapshot);
  const options = liquidAccounts(accounts);
  const [account, setAccount] = useState(cashAccounts(accounts)[0] ?? options[0] ?? "");
  // Sebelum diketik, belum ada uang asli yang bisa dibandingkan.
  const [typed, setTyped] = useState<number>();
  const expected = balances(accounts, transactions).get(account) ?? 0;
  const actual = typed ?? 0;
  const gap = balanceGap(expected, actual);

  if (entry.saved?.kind === "adjustment") {
    const { saved } = entry;
    return (
      <RecordedScreen
        snapshot={snapshot}
        text={`Saldo ${saved.account} disesuaikan ${saved.direction === "out" ? "-" : "+"}${formatRupiah(saved.amount)}`}
        account={saved.account}
        onRestart={onRestart}
        restart="Cocokkan lagi"
      />
    );
  }

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };
  const dateProblem = entry.problem("date");
  const matched = typed !== undefined && gap.amount === 0;

  return (
    <EntryFrame
      title="Cocokkan saldo"
      submit={matched ? "Saldo sudah cocok" : "Simpan penyesuaian"}
      back="/app/saldo"
      amountLabel={`${account} yang ada sekarang`}
      disabled={typed === undefined || matched}
      amount={actual}
      onAmount={change(setTyped)}
      entry={entry}
      onSubmit={() => entry.save({ kind: "adjustment", account, expected, ...gap }, submitOnline)}
    >
      <div className={styles.field}>
        <SelectInput label="Akun" value={account} options={options} onChange={change((name: string) => {
          setAccount(name);
          setTyped(undefined);
        })} />
      </div>
      <h2 className={styles.heading}>Hasilnya</h2>
      <ul className={styles.balances}>
        <li className={`${rowClass} ${styles.balance}`}>
          <RowText title="Saldo di Sisain" />
          <MoneyText amount={expected} />
        </li>
        {typed !== undefined && (
          <>
            <li className={`${rowClass} ${styles.balance}`}>
              <RowText title="Uang asli" />
              <MoneyText amount={actual} />
            </li>
            <li className={`${rowClass} ${styles.balance}`}>
              <RowText title="Selisih" />
              <MoneyText amount={gap.amount} kind={matched ? undefined : gap.direction === "out" ? "expense" : "income"} />
            </li>
          </>
        )}
      </ul>
      <p className={`${infoClass} ${styles.info}`}>
        {typed === undefined
          ? `Isi jumlah uang di ${accountLabel(account)} yang sebenarnya.`
          : matched
            ? "Tidak ada yang perlu dicatat."
            : `Selisihnya dicatat sebagai ${gap.direction === "out" ? "pengeluaran" : "uang masuk"} kategori Tidak tercatat.`}
      </p>
      {dateProblem && (
        <div className={styles.field}>
          <ErrorNotice>{dateProblem}</ErrorNotice>
        </div>
      )}
    </EntryFrame>
  );
}
