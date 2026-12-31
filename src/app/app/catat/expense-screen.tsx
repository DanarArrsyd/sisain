"use client";

import { useState } from "react";
import { ChoiceChips } from "@/components/choice-chips";
import { DateTimeInput, SelectInput, TextInput } from "@/components/field";
import { accountsFor, expenseCategories, lastChoice, methodsFor, type Method } from "@/domain/entry-choices";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { MAX_NOTE } from "@/domain/new-entry";
import { EntryFrame, EntryScreen, useEntry } from "../entry-form";
import styles from "../entry-form.module.css";
import { RecordedScreen } from "../recorded-screen";

const presets = [10, 20, 50, 100].map((thousands) => ({ label: `${thousands} rb`, amount: thousands * 1_000 }));
const SHOWN_CATEGORIES = 3;

export function ExpenseScreen() {
  return <EntryScreen>{(snapshot, restart) => <ExpenseForm snapshot={snapshot} onRestart={restart} />}</EntryScreen>;
}

function ExpenseForm({ snapshot, onRestart }: { snapshot: LedgerSnapshot; onRestart: () => void }) {
  const { ledger } = snapshot;
  const entry = useEntry(snapshot);
  // Urutannya tetap selama form terbuka, supaya tombolnya tidak berpindah saat data terbaru datang.
  const [categories] = useState(() => expenseCategories(ledger));
  const [choice, setChoice] = useState(() => lastChoice(ledger));
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState<string | null>(null);
  const [allCategories, setAllCategories] = useState(categories.length <= SHOWN_CATEGORIES + 1);
  const [note, setNote] = useState("");
  const [detailed, setDetailed] = useState(false);

  const from = choice?.from ?? "";
  const draft = { kind: "expense", amount, category: category ?? "", method: choice?.method ?? "", from, note: note || null } as const;

  if (entry.saved?.kind === "expense") {
    const { saved } = entry;
    return <RecordedScreen snapshot={snapshot} text={`${saved.category} ${formatRupiah(saved.amount)} pakai ${saved.method}`} queued={entry.queued} account={saved.from} onRestart={onRestart} />;
  }

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };
  const accounts = choice ? accountsFor(choice.method, ledger.accounts) : [];
  const dateProblem = entry.problem("date");

  return (
    <EntryFrame
      title="Catat belanja"
      submit="Simpan belanja"
      amount={amount}
      onAmount={change(setAmount)}
      presets={detailed ? undefined : presets}
      roomy={!detailed}
      entry={entry}
      source={{ name: from, balance: entry.after(draft).get(from) ?? 0 }}
      onSubmit={() => entry.save(draft)}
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
        value={choice?.method ?? null}
        onChange={change((method: string) => setChoice({ method: method as Method, from: accountsFor(method as Method, ledger.accounts)[0]! }))}
      />
      {accounts.length > 1 && (
        <div className={styles.field}>
          <SelectInput label="Dari akun" value={from} options={accounts} onChange={change((name: string) => setChoice({ method: choice!.method, from: name }))} />
        </div>
      )}
      {detailed || dateProblem ? (
        <>
          <div className={styles.field}>
            <DateTimeInput label="Tanggal dan jam" value={entry.when ?? ""} max={entry.now()} onChange={change(entry.setWhen)} error={dateProblem} />
          </div>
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
