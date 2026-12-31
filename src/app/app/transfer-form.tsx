"use client";

import { useState, type ReactNode } from "react";
import { AmountInput, SelectInput } from "@/components/field";
import { ErrorNotice, infoClass } from "@/components/notice";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { EntryFrame, useEntry } from "./entry-form";
import styles from "./entry-form.module.css";
import { RecordedScreen } from "./recorded-screen";

type Props = {
  kind: "withdrawal" | "transfer";
  snapshot: LedgerSnapshot;
  onRestart: () => void;
  title: string;
  submit: string;
  back?: string;
  presets: readonly { label: string; amount: number }[];
  sources: string[];
  targets: string[];
  /** Tarik tunai biasanya hanya punya satu tujuan, jadi pilihannya tidak perlu tampil. */
  hideSingleTarget?: boolean;
  feeHint: string;
  info: string;
  describe: (saved: { amount: number; from: string; to: string }) => string;
  summary?: (from: string, to: string, after: Map<string, number>) => ReactNode;
};

/** Tarik tunai dan pindah antar akun menulis baris yang sama, jadi form-nya juga sama. */
export function TransferForm({ kind, snapshot, onRestart, title, submit, back, presets, sources, targets, hideSingleTarget, feeHint, info, describe, summary }: Props) {
  const entry = useEntry(snapshot);
  const [amount, setAmount] = useState(0);
  const [from, setFrom] = useState(sources[0] ?? "");
  const [chosenTo, setTo] = useState<string>();
  const [fee, setFee] = useState(0);
  const options = targets.filter((name) => name !== from);
  const to = chosenTo !== undefined && options.includes(chosenTo) ? chosenTo : (options[0] ?? "");
  const draft = { kind, amount, from, to, fee };

  if (entry.saved?.kind === kind) {
    const { saved } = entry;
    return (
      <RecordedScreen
        snapshot={snapshot}
        text={describe(saved)}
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
      title={title}
      submit={submit}
      back={back}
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
      {!(hideSingleTarget && options.length <= 1) && (
        <div className={styles.field}>
          <SelectInput label="Ke" value={to} options={options} onChange={change(setTo)} />
        </div>
      )}
      <div className={styles.field}>
        <AmountInput label="Biaya admin" hint={feeHint} value={fee} onChange={change(setFee)} error={entry.problem("fee")} />
      </div>
      {summary?.(from, to, after)}
      <p className={`${infoClass} ${styles.info}`}>{info}</p>
      {dateProblem && (
        <div className={styles.field}>
          <ErrorNotice>{dateProblem}</ErrorNotice>
        </div>
      )}
    </EntryFrame>
  );
}
