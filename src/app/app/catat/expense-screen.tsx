"use client";

import { useState } from "react";
import { ChoiceChips } from "@/components/choice-chips";
import { SelectInput, TextInput } from "@/components/field";
import { accountsFor, expenseCategories, isMethod, lastChoice, methodsFor, type Method } from "@/domain/entry-choices";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { MAX_NOTE, type Expense } from "@/domain/new-entry";
import { EntryFrame, EntryScreen, WhenInput, smallPresets, useEntry, type EntryState } from "../entry-form";
import styles from "../entry-form.module.css";
import { RecordedScreen } from "../recorded-screen";

const SHOWN_CATEGORIES = 3;

export function ExpenseScreen() {
  return <EntryScreen>{(snapshot, restart) => <ExpenseForm snapshot={snapshot} onRestart={restart} />}</EntryScreen>;
}

function ExpenseForm({ snapshot, onRestart }: { snapshot: LedgerSnapshot; onRestart: () => void }) {
  const entry = useEntry(snapshot);
  if (entry.saved?.kind === "expense") {
    const { saved } = entry;
    return <RecordedScreen snapshot={snapshot} text={`${saved.category} ${formatRupiah(saved.amount)} pakai ${saved.method}`} queued={entry.queued} account={saved.from} daily onRestart={onRestart} />;
  }
  return <ExpenseFields snapshot={snapshot} entry={entry} title="Catat belanja" submit="Simpan belanja" onSubmit={(draft) => entry.save(draft)} />;
}

export type ExpenseDraft = Omit<Expense, "id" | "date" | "time">;
type FieldsProps = {
  snapshot: LedgerSnapshot;
  entry: EntryState;
  /** Isi transaksi yang sedang diubah. */
  initial?: ExpenseDraft;
  title: string;
  submit: string;
  back?: string;
  onSubmit: (draft: ExpenseDraft) => void;
};

export function ExpenseFields({ snapshot, entry, initial, title, submit, back, onSubmit }: FieldsProps) {
  const { ledger } = snapshot;
  // Urutannya tetap selama form terbuka, supaya tombolnya tidak berpindah saat data terbaru datang.
  const [categories] = useState(() => expenseCategories(ledger));
  const [choice, setChoice] = useState(() => (initial ? { method: initial.method, from: initial.from } : lastChoice(ledger)));
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [category, setCategory] = useState<string | null>(initial?.category ?? null);
  // Kategori yang sudah terpilih harus terlihat.
  const [allCategories, setAllCategories] = useState(categories.length <= SHOWN_CATEGORIES + 1 || (initial !== undefined && categories.indexOf(initial.category) >= SHOWN_CATEGORIES));
  const [note, setNote] = useState(initial?.note ?? "");
  const [detailed, setDetailed] = useState(initial !== undefined);

  const from = choice?.from ?? "";
  const draft = { kind: "expense", amount, category: category ?? "", method: choice?.method ?? "", from, note: note || null } as const satisfies ExpenseDraft;

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };
  const accounts = choice && isMethod(choice.method) ? accountsFor(choice.method, ledger.accounts) : [];

  return (
    <EntryFrame
      title={title}
      submit={submit}
      back={back}
      amount={amount}
      onAmount={change(setAmount)}
      presets={detailed ? undefined : smallPresets}
      roomy={!detailed}
      entry={entry}
      source={{ name: from, balance: entry.after(draft).get(from) ?? 0 }}
      onSubmit={() => onSubmit(draft)}
    >
      <ChoiceChips
        label="Untuk apa"
        options={allCategories ? categories : categories.slice(0, SHOWN_CATEGORIES)}
        value={category}
        onChange={change(setCategory)}
        onMore={allCategories ? undefined : () => setAllCategories(true)}
        error={entry.problem("category")}
      />
      <ChoiceChips
        label="Bayar pakai"
        options={methodsFor(ledger.accounts)}
        value={choice?.method || null}
        onChange={change((method: string) => setChoice({ method: method as Method, from: accountsFor(method as Method, ledger.accounts)[0]! }))}
      />
      {accounts.length > 1 && (
        <div className={styles.field}>
          <SelectInput label="Dari akun" value={from} options={accounts} onChange={change((name: string) => setChoice({ method: choice!.method, from: name }))} />
        </div>
      )}
      {detailed || entry.problem("date") ? (
        <>
          <WhenInput entry={entry} onChange={change(entry.setWhen)} />
          <div className={styles.field}>
            <TextInput label="Catatan" placeholder="Contoh: makan siang" maxLength={MAX_NOTE} value={note} onChange={change(setNote)} error={entry.problem("note")} />
          </div>
        </>
      ) : (
        <button
          className={styles.more}
          type="button"
          onClick={() => {
            entry.setWhen(entry.when ?? entry.now());
            setDetailed(true);
          }}
        >
          Tambah detail
        </button>
      )}
    </EntryFrame>
  );
}
