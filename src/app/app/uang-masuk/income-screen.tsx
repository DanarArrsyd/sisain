"use client";

import { useState } from "react";
import { ChoiceChips } from "@/components/choice-chips";
import { TextInput } from "@/components/field";
import { incomeCategories, isAutomatic, lastIncomeAccount, liquidAccounts } from "@/domain/entry-choices";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { MAX_NOTE, type Income } from "@/domain/new-entry";
import { EntryFrame, EntryScreen, WhenInput, useEntry, type EntryState } from "../entry-form";
import styles from "../entry-form.module.css";
import { RecordedScreen } from "../recorded-screen";

const SHOWN_CATEGORIES = 3;

export function IncomeScreen() {
  return <EntryScreen>{(snapshot, restart) => <IncomeForm snapshot={snapshot} onRestart={restart} />}</EntryScreen>;
}

function IncomeForm({ snapshot, onRestart }: { snapshot: LedgerSnapshot; onRestart: () => void }) {
  const entry = useEntry(snapshot);
  if (entry.saved?.kind === "income") {
    const { saved } = entry;
    return <RecordedScreen snapshot={snapshot} text={`${saved.category} ${formatRupiah(saved.amount)} masuk ke ${saved.to}`} queued={entry.queued} account={saved.to} onRestart={onRestart} />;
  }
  return <IncomeFields snapshot={snapshot} entry={entry} title="Uang masuk" submit="Simpan uang masuk" onSubmit={(draft) => entry.save(draft)} />;
}

export type IncomeDraft = Omit<Income, "id" | "date" | "time">;
type FieldsProps = {
  snapshot: LedgerSnapshot;
  entry: EntryState;
  /** Isi transaksi yang sedang diubah. */
  initial?: IncomeDraft;
  title: string;
  submit: string;
  back?: string;
  onSubmit: (draft: IncomeDraft) => void;
};

export function IncomeFields({ snapshot, entry, initial, title, submit, back, onSubmit }: FieldsProps) {
  const { ledger } = snapshot;
  // Urutannya tetap selama form terbuka, supaya tombolnya tidak berpindah saat data terbaru datang.
  const [categories] = useState(() => incomeCategories(ledger));
  const shown = categories.filter((name) => !isAutomatic(name)).slice(0, SHOWN_CATEGORIES);
  // Kategori yang sudah terpilih harus terlihat.
  const [allCategories, setAllCategories] = useState(initial !== undefined && !shown.includes(initial.category));
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [category, setCategory] = useState<string | null>(initial?.category ?? null);
  const [to, setTo] = useState(() => initial?.to ?? lastIncomeAccount(ledger));
  const [note, setNote] = useState(initial?.note ?? "");
  const draft = { kind: "income", amount, category: category ?? "", to: to ?? "", note: note || null } as const satisfies IncomeDraft;

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };

  return (
    <EntryFrame title={title} submit={submit} back={back} amount={amount} onAmount={change(setAmount)} entry={entry} onSubmit={() => onSubmit(draft)}>
      <ChoiceChips
        label="Dari mana"
        options={allCategories ? categories : shown}
        value={category}
        onChange={change(setCategory)}
        onMore={allCategories || shown.length === categories.length ? undefined : () => setAllCategories(true)}
        error={entry.problem("category")}
      />
      <ChoiceChips label="Masuk ke" options={liquidAccounts(ledger.accounts)} value={to} onChange={change(setTo)} />
      <WhenInput entry={entry} onChange={change(entry.setWhen)} />
      <div className={styles.field}>
        <TextInput label="Catatan" placeholder="Contoh: jual barang bekas" maxLength={MAX_NOTE} value={note} onChange={change(setNote)} error={entry.problem("note")} />
      </div>
    </EntryFrame>
  );
}
