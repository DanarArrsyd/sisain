"use client";

import { useState } from "react";
import { ChoiceChips } from "@/components/choice-chips";
import { DateInput, TextInput } from "@/components/field";
import { SwitchRow } from "@/components/switch-row";
import { todayIn } from "@/domain/date";
import { SALARY_CATEGORY, incomeCategories, isAutomatic, lastIncomeAccount, liquidAccounts } from "@/domain/entry-choices";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { MAX_NOTE, type Income } from "@/domain/new-entry";
import { currentPeriod, suggestPayday } from "@/domain/period";
import { submitNow } from "@/offline/use-ledger";
import { EntryFrame, EntryScreen, WhenInput, useEntry, type EntryState } from "../entry-form";
import styles from "../entry-form.module.css";
import { startIncome, startsWithSalary } from "./start";
import { RecordedScreen } from "../recorded-screen";

const SHOWN_CATEGORIES = 3;

export function IncomeScreen() {
  return <EntryScreen>{(snapshot, restart) => (
    <IncomeForm
      snapshot={snapshot}
      onRestart={() => {
        startIncome(false);
        restart();
      }}
    />
  )}</EntryScreen>;
}

function IncomeForm({ snapshot, onRestart }: { snapshot: LedgerSnapshot; onRestart: () => void }) {
  const entry = useEntry(snapshot);
  if (entry.saved?.kind === "income") {
    const { saved } = entry;
    return <RecordedScreen snapshot={snapshot} text={`${saved.category} ${formatRupiah(saved.amount)} masuk ke ${saved.to}`} queued={entry.queued} account={saved.to} onRestart={onRestart} />;
  }
  if (entry.saved?.kind === "salary") {
    const { saved } = entry;
    return <RecordedScreen snapshot={snapshot} text={`Gaji ${formatRupiah(saved.amount)} masuk ke ${saved.to}`} account={saved.to} onRestart={onRestart} />;
  }
  return (
    <IncomeFields
      snapshot={snapshot}
      entry={entry}
      title="Uang masuk"
      submit={(isSalary) => (isSalary ? "Simpan gaji" : "Simpan uang masuk")}
      onSubmit={({ kind, amount, category, to, note, startsPeriod, nextPayday }) =>
        category === SALARY_CATEGORY ? entry.save({ kind: "salary", amount, to, note, startsPeriod, nextPayday }, submitNow) : entry.save({ kind, amount, category, to, note })
      }
    />
  );
}

/** Dua yang terakhir hanya berlaku untuk Gaji. */
export type IncomeDraft = Omit<Income, "id" | "date" | "time"> & { startsPeriod: boolean; nextPayday: string | null };
type FieldsProps = {
  snapshot: LedgerSnapshot;
  entry: EntryState;
  /** Isi transaksi yang sedang diubah. */
  initial?: Omit<IncomeDraft, "nextPayday">;
  title: string;
  submit: (isSalary: boolean) => string;
  back?: string;
  onSubmit: (draft: IncomeDraft) => void;
};

export function IncomeFields({ snapshot, entry, initial, title, submit, back, onSubmit }: FieldsProps) {
  const { ledger } = snapshot;
  // Urutannya tetap selama form terbuka, supaya tombolnya tidak berpindah saat data terbaru datang.
  const [categories] = useState(() => incomeCategories(ledger));
  const shown = [SALARY_CATEGORY, ...categories.filter((name) => name !== SALARY_CATEGORY && !isAutomatic(name)).slice(0, SHOWN_CATEGORIES)];
  // Kategori yang sudah terpilih harus terlihat.
  const [allCategories, setAllCategories] = useState(initial !== undefined && !shown.includes(initial.category));
  const [amount, setAmount] = useState(initial?.amount ?? 0);
  const [category, setCategory] = useState<string | null>(() => initial?.category ?? (startsWithSalary() ? SALARY_CATEGORY : null));
  const [to, setTo] = useState(() => initial?.to ?? lastIncomeAccount(ledger));
  const [note, setNote] = useState(initial?.note ?? "");
  const [startsPeriod, setStartsPeriod] = useState(initial?.category === SALARY_CATEGORY ? initial.startsPeriod : true);
  const [chosenPayday, setPayday] = useState<string>();

  const isSalary = category === SALARY_CATEGORY;
  const date = (entry.when ?? entry.now()).slice(0, 10);
  const today = todayIn(snapshot.timeZone, new Date());
  // Gaji dari periode yang sudah lewat tidak mengubah perkiraan, begitu juga saat mengubah gaji lama.
  const asksPayday = isSalary && startsPeriod && !initial && date >= currentPeriod(ledger, today).from;
  const payday = chosenPayday ?? (date ? suggestPayday(date, today) : "");
  const draft = {
    kind: "income",
    amount,
    category: category ?? "",
    to: to ?? "",
    note: note || null,
    startsPeriod: isSalary && startsPeriod,
    nextPayday: asksPayday ? payday : null,
  } as const satisfies IncomeDraft;

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };

  return (
    <EntryFrame title={title} submit={submit(isSalary)} back={back} amount={amount} onAmount={change(setAmount)} entry={entry} onSubmit={() => onSubmit(draft)}>
      <ChoiceChips
        label="Dari mana"
        options={allCategories ? categories : shown}
        value={category}
        onChange={change(setCategory)}
        onMore={allCategories || shown.length === categories.length ? undefined : () => setAllCategories(true)}
        error={entry.problem("category")}
      />
      <ChoiceChips label="Masuk ke" options={liquidAccounts(ledger.accounts)} value={to} onChange={change(setTo)} />
      {isSalary && <SwitchRow title="Mulai periode baru" detail="Budget kembali dari nol. Matikan untuk gaji susulan" checked={startsPeriod} onChange={change(setStartsPeriod)} />}
      {asksPayday && (
        <div className={styles.field}>
          <DateInput label="Perkiraan gajian berikutnya" value={payday} min={today} onChange={change(setPayday)} error={entry.problem("payday")} />
        </div>
      )}
      <WhenInput entry={entry} onChange={change(entry.setWhen)} />
      <div className={styles.field}>
        <TextInput label="Catatan" placeholder="Contoh: jual barang bekas" maxLength={MAX_NOTE} value={note} onChange={change(setNote)} error={entry.problem("note")} />
      </div>
    </EntryFrame>
  );
}
