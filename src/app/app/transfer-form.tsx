"use client";

import { useState, type ReactNode } from "react";
import { AmountInput, SelectInput } from "@/components/field";
import { ErrorNotice, infoClass } from "@/components/notice";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { EntryFrame, WhenInput, useEntry, type EntryState } from "./entry-form";
import styles from "./entry-form.module.css";
import { RecordedScreen } from "./recorded-screen";

type FieldsProps = {
  entry: EntryState;
  /** Isi transaksi yang sedang diubah. */
  initial?: TransferDraft;
  title: string;
  submit: string;
  back?: string;
  presets?: readonly { label: string; amount: number }[];
  sources: string[];
  targets: string[];
  /** Tarik tunai biasanya hanya punya satu tujuan, jadi pilihannya tidak perlu tampil. */
  hideSingleTarget?: boolean;
  feeHint: string;
  info: string;
  summary?: (from: string, to: string, after: Map<string, number>) => ReactNode;
  onSubmit: (draft: TransferDraft) => void;
};
export type TransferDraft = { kind: "transfer" | "withdrawal"; amount: number; from: string; to: string; fee: number };
type Props = Omit<FieldsProps, "entry" | "initial" | "onSubmit"> & {
  kind: TransferDraft["kind"];
  snapshot: LedgerSnapshot;
  onRestart: () => void;
  describe: (saved: { amount: number; from: string; to: string }) => string;
};

/** Tarik tunai dan pindah antar akun menulis baris yang sama, jadi form-nya juga sama. */
export function TransferForm({ kind, snapshot, onRestart, describe, ...fields }: Props) {
  const entry = useEntry(snapshot);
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
  return <TransferFields {...fields} entry={entry} onSubmit={(draft) => entry.save({ ...draft, kind })} />;
}

export function TransferFields({ entry, initial, title, submit, back, presets, sources, targets, hideSingleTarget, feeHint, info, summary, onSubmit }: FieldsProps) {
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [from, setFrom] = useState(initial?.from ?? sources[0] ?? "");
  const [chosenTo, setTo] = useState(initial?.to);
  const [fee, setFee] = useState(initial?.fee ?? 0);
  const options = targets.filter((name) => name !== from);
  const to = chosenTo !== undefined && options.includes(chosenTo) ? chosenTo : (options[0] ?? "");
  const draft = { kind: "transfer", amount, from, to, fee } as const;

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
      onSubmit={() => onSubmit(draft)}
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
      {initial && <WhenInput entry={entry} onChange={change(entry.setWhen)} />}
      {summary?.(from, to, after)}
      <p className={`${infoClass} ${styles.info}`}>{info}</p>
      {!initial && dateProblem && (
        <div className={styles.field}>
          <ErrorNotice>{dateProblem}</ErrorNotice>
        </div>
      )}
    </EntryFrame>
  );
}
