"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import buttons from "@/components/button.module.css";
import { DateInput, DateTimeInput, HeroAmountInput } from "@/components/field";
import { useKeyboardInset } from "@/components/keyboard";
import { ErrorNotice, warningClass } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { accountLabel } from "@/domain/account-label";
import { timeIn, todayIn } from "@/domain/date";
import { balances } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { checkEntry, entryTransactions, type Entry, type EntryField } from "@/domain/new-entry";
import { submitEntry, submitNow, submitOnline, useSavedLedger } from "@/offline/use-ledger";
import styles from "./entry-form.module.css";

export const failures = {
  busy: "Sheet sedang dipakai proses lain. Tunggu sebentar, lalu simpan lagi.",
  conflict: "Catatan ini sudah tersimpan dengan isi sebelumnya. Periksa di Beranda.",
  google: "Google Sheet tidak menjawab. Catatan belum tentu tersimpan. Simpan lagi, isinya tidak akan dobel.",
  pending: "Masih ada transaksi yang belum terkirim. Buka Beranda saat online supaya terkirim, lalu cocokkan lagi.",
  offline: "Tidak ada internet. Catatan belum tersimpan. Periksa internet, lalu simpan lagi.",
};

export const smallPresets = [10, 20, 50, 100].map((thousands) => ({ label: `${thousands} rb`, amount: thousands * 1_000 }));

const queuedTexts = {
  "queued-offline": "Tersimpan di HP. Dikirim saat online.",
  queued: "Tersimpan di HP. Dikirim lagi otomatis.",
};

/** Form memakai data yang sudah ada di HP. Tanpa data itu, Beranda yang menentukan layar berikutnya. */
export function EntryScreen({ children }: { children: (snapshot: LedgerSnapshot, restart: () => void) => ReactNode }) {
  const router = useRouter();
  const snapshot = useSavedLedger();
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!snapshot) router.replace("/app");
  }, [snapshot, router]);
  if (!snapshot) return null;
  return <Round key={round}>{children(snapshot, () => setRound(round + 1))}</Round>;
}

const Round = ({ children }: { children: ReactNode }) => children;

const nowIn = (timeZone: string) => {
  const now = new Date();
  return `${todayIn(timeZone, now)}T${timeIn(timeZone, now)}`;
};

export type Draft = Entry extends infer E ? (E extends Entry ? Omit<E, "id" | "date" | "time"> : never) : never;

/** Satu form adalah satu kejadian. ID dan waktunya tetap saat simpan diulang, supaya tidak menjadi baris dobel. */
export function useEntry(snapshot: LedgerSnapshot) {
  const router = useRouter();
  const [id] = useState(() => crypto.randomUUID());
  const [when, setWhen] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Entry>();
  const [queued, setQueued] = useState<string>();
  const [invalid, setInvalid] = useState<{ field: EntryField; problem: string }>();
  const [failure, setFailure] = useState<keyof typeof failures>();

  function showProblem(problem: typeof invalid) {
    setInvalid(problem);
    // Pesannya bisa berada di luar layar kalau form sedang digulir.
    if (problem) requestAnimationFrame(() => document.querySelector('form [role="alert"], form [aria-invalid="true"]')?.scrollIntoView({ block: "center" }));
  }

  async function save(draft: Draft, submit: typeof submitEntry | typeof submitOnline | typeof submitNow = submitEntry) {
    if (saving) return;
    const moment = when ?? nowIn(snapshot.timeZone);
    const [date = "", time = ""] = moment.split("T");
    const entry = { ...draft, id, date, time: time.slice(0, 5) } as Entry;
    const { accounts, categories, bills } = snapshot.ledger;
    const checked = checkEntry(entry, { today: todayIn(snapshot.timeZone, new Date()), accounts, categories, bills });
    setFailure(undefined);
    showProblem(checked.ok ? undefined : checked);
    if (!checked.ok) return;

    setWhen(moment);
    setSaving(true);
    const outcome = await submit(entry);
    setSaving(false);
    if (outcome === "saved" || outcome === "queued" || outcome === "queued-offline") {
      setQueued(outcome === "saved" ? undefined : queuedTexts[outcome]);
      setSaved(entry);
    } else if (outcome === "closed") router.replace("/app");
    else if (typeof outcome === "object") showProblem({ field: outcome.invalid, problem: outcome.problem });
    else setFailure(outcome);
  }

  return {
    when,
    setWhen,
    now: () => nowIn(snapshot.timeZone),
    save,
    saving,
    saved,
    queued,
    failure,
    problem: (field: EntryField) => (invalid?.field === field ? invalid.problem : undefined),
    clearProblem: () => setInvalid(undefined),
    /** Saldo semua akun kalau isian ini disimpan. */
    after: (draft: Draft) =>
      balances(snapshot.ledger.accounts, [...snapshot.ledger.transactions, ...entryTransactions({ ...draft, id, date: "", time: "" } as Entry, snapshot.ledger.bills)]),
  };
}

/** Yang dibutuhkan isi form, baik saat mencatat maupun saat mengubah. */
export type EntryState = Pick<ReturnType<typeof useEntry>, "when" | "setWhen" | "now" | "saving" | "failure" | "problem" | "clearProblem" | "after"> & {
  /** Baris Sheet yang jamnya kosong tetap tanpa jam setelah diubah. */
  dateOnly?: boolean;
};
export type Failure = keyof typeof failures;

export function WhenInput({ entry, onChange }: { entry: EntryState; onChange: (value: string) => void }) {
  const value = entry.when ?? entry.now();
  const error = entry.problem("date");
  return (
    <div className={styles.field}>
      {entry.dateOnly ? (
        <DateInput label="Tanggal" value={value} max={entry.now().slice(0, 10)} onChange={onChange} error={error} />
      ) : (
        <DateTimeInput label="Tanggal dan jam" value={value} max={entry.now()} onChange={onChange} error={error} />
      )}
    </div>
  );
}

type FrameProps = {
  title: string;
  submit: string;
  /** Batal kembali ke layar yang membuka form ini. */
  back?: string;
  amountLabel?: string;
  disabled?: boolean;
  amount: number;
  onAmount: (amount: number) => void;
  presets?: readonly { label: string; amount: number }[];
  roomy?: boolean;
  entry: EntryState;
  /** Akun yang uangnya keluar, dengan saldonya setelah disimpan. */
  source?: { name: string; balance: number };
  onSubmit: () => void;
  children: ReactNode;
};

export function EntryFrame({ title, submit, back = "/app", amountLabel, disabled = false, amount, onAmount, presets, roomy, entry, source, onSubmit, children }: FrameProps) {
  const footer = useRef<HTMLDivElement>(null);
  useKeyboardInset(footer);
  const amountProblem = entry.problem("amount");
  const otherProblem = entry.problem("entry") ?? entry.problem("from") ?? entry.problem("to");
  return (
    <form
      noValidate
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <PocketScreen
        top={
          <div className={roomy ? styles.roomy : undefined}>
            <div className={styles.bar}>
              <h1 className={styles.title}>{title}</h1>
              <Link className={styles.cancel} href={back}>
                Batal
              </Link>
            </div>
            <HeroAmountInput label={amountLabel} value={amount} onChange={onAmount} presets={presets} errorId={amountProblem && "amount-problem"} />
          </div>
        }
      >
        {amountProblem && (
          <p id="amount-problem" className={styles.problem} role="alert">
            {amountProblem}
          </p>
        )}
        {children}
        <div className={styles.spacer} />
        <div ref={footer} className={styles.footer}>
          {entry.failure && <ErrorNotice>{failures[entry.failure]}</ErrorNotice>}
          {otherProblem && <ErrorNotice>{otherProblem}</ErrorNotice>}
          {source && amount > 0 && source.balance < 0 && (
            <p className={warningClass}>
              Saldo {accountLabel(source.name)} akan menjadi <span className={styles.figure}>{formatRupiah(source.balance)}.</span>
            </p>
          )}
          <button className={buttons.success} type="submit" disabled={disabled || entry.saving}>
            {entry.saving ? "Menyimpan" : submit}
          </button>
        </div>
      </PocketScreen>
    </form>
  );
}
