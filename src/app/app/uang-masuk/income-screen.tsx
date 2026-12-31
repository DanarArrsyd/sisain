"use client";

import { useState } from "react";
import { ChoiceChips } from "@/components/choice-chips";
import { DateTimeInput, TextInput } from "@/components/field";
import { incomeCategories, isAutomatic, lastIncomeAccount, liquidAccounts } from "@/domain/entry-choices";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { MAX_NOTE } from "@/domain/new-entry";
import { EntryFrame, EntryScreen, useEntry } from "../entry-form";
import styles from "../entry-form.module.css";
import { RecordedScreen } from "../recorded-screen";

const SHOWN_CATEGORIES = 3;

export function IncomeScreen() {
  return <EntryScreen>{(snapshot, restart) => <IncomeForm snapshot={snapshot} onRestart={restart} />}</EntryScreen>;
}

function IncomeForm({ snapshot, onRestart }: { snapshot: LedgerSnapshot; onRestart: () => void }) {
  const { ledger } = snapshot;
  const entry = useEntry(snapshot);
  // Urutannya tetap selama form terbuka, supaya tombolnya tidak berpindah saat data terbaru datang.
  const [categories] = useState(() => incomeCategories(ledger));
  const [allCategories, setAllCategories] = useState(false);
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState<string | null>(null);
  const [to, setTo] = useState(() => lastIncomeAccount(ledger));
  const [note, setNote] = useState("");
  const shown = categories.filter((name) => !isAutomatic(name)).slice(0, SHOWN_CATEGORIES);
  const draft = { kind: "income", amount, category: category ?? "", to: to ?? "", note: note || null } as const;

  if (entry.saved?.kind === "income") {
    const { saved } = entry;
    return <RecordedScreen snapshot={snapshot} text={`${saved.category} ${formatRupiah(saved.amount)} masuk ke ${saved.to}`} queued={entry.queued} account={saved.to} onRestart={onRestart} />;
  }

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };

  return (
    <EntryFrame title="Uang masuk" submit="Simpan uang masuk" amount={amount} onAmount={change(setAmount)} entry={entry} onSubmit={() => entry.save(draft)}>
      <ChoiceChips
        label="Dari mana"
        options={allCategories ? categories : shown}
        value={category}
        onChange={change(setCategory)}
        onMore={allCategories || shown.length === categories.length ? undefined : () => setAllCategories(true)}
        error={entry.problem("category")}
      />
      <ChoiceChips label="Masuk ke" options={liquidAccounts(ledger.accounts)} value={to} onChange={change(setTo)} />
      <div className={styles.field}>
        <DateTimeInput label="Tanggal dan jam" value={entry.when ?? entry.now()} max={entry.now()} onChange={change(entry.setWhen)} error={entry.problem("date")} />
      </div>
      <div className={styles.field}>
        <TextInput label="Catatan" placeholder="Contoh: jual barang bekas" maxLength={MAX_NOTE} value={note} onChange={change(setNote)} error={entry.problem("note")} />
      </div>
    </EntryFrame>
  );
}
