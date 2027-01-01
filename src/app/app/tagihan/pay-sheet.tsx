"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import buttons from "@/components/button.module.css";
import { ChoiceChips } from "@/components/choice-chips";
import { AmountInput } from "@/components/field";
import { ErrorNotice, warningClass } from "@/components/notice";
import { parseBillLink, type Due } from "@/domain/bills";
import { formatDate } from "@/domain/date";
import { lastChoice, liquidAccounts } from "@/domain/entry-choices";
import { newestFirst, type Ledger } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { payBill } from "@/offline/use-ledger";
import { failures, useEntry } from "../entry-form";
import styles from "./pay-sheet.module.css";

/** Akun yang terakhir dipakai untuk tagihan ini, lalu akun belanja terakhir. */
function usualAccount(ledger: Ledger, billId: string): string | null {
  const options = liquidAccounts(ledger.accounts);
  const last = newestFirst(ledger.transactions).find(({ link, from }) => parseBillLink(link)?.id === billId && from !== null && options.includes(from));
  return last?.from ?? lastChoice(ledger)?.from ?? options[0] ?? null;
}

type Props = { snapshot: LedgerSnapshot; due: Due; onPaid: () => void; onClose: () => void };

export function PaySheet({ snapshot, due: { bill, month, date }, onPaid, onClose }: Props) {
  const { ledger } = snapshot;
  const dialog = useRef<HTMLDialogElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const entry = useEntry(snapshot);
  const [amount, setAmount] = useState(bill.amount);
  const [from, setFrom] = useState(() => usualAccount(ledger, bill.id));

  useEffect(() => {
    // Tanpa ini, fokusnya jatuh ke nominal dan keyboard menutupi lembarnya.
    submit.current?.setAttribute("autofocus", "");
    dialog.current?.showModal();
  }, []);

  const isPaid = entry.saved !== undefined;
  useEffect(() => {
    if (!isPaid) return;
    onPaid();
    dialog.current?.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaid]);

  const draft = { kind: "bill", amount, bill: bill.id, month, from: from ?? "" } as const;
  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    entry.clearProblem();
  };
  // Setelah tersimpan, pembayarannya sudah ada di saldo.
  const balance = from === null || isPaid ? undefined : entry.after(draft).get(from);
  const problem = entry.problem("entry") ?? entry.problem("date");

  return (
    <BottomSheet ref={dialog} title={`Bayar ${bill.name}`} onClose={onClose}>
      <form
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void entry.save(draft, payBill);
        }}
      >
        <dl className={styles.due}>
          <dt>Jatuh tempo</dt>
          <dd>{formatDate(date)}</dd>
        </dl>
        <AmountInput label="Nominal" value={amount} onChange={change(setAmount)} error={entry.problem("amount")} />
        <ChoiceChips label="Bayar dari" options={liquidAccounts(ledger.accounts)} value={from} onChange={change(setFrom)} error={entry.problem("from")} />
        {balance !== undefined && (
          <p className={`${balance < 0 ? warningClass : styles.after} ${styles.balance}`}>
            Saldo {from} jadi <span className={styles.figure}>{formatRupiah(balance)}.</span>
          </p>
        )}
        {(problem || entry.failure) && (
          <div className={styles.failure}>
            <ErrorNotice>{problem ?? failures[entry.failure!]}</ErrorNotice>
          </div>
        )}
        <div className={styles.actions}>
          <button className={buttons.cancel} type="button" onClick={() => dialog.current?.close()}>
            Batal
          </button>
          <button ref={submit} className={`${buttons.success} ${styles.submit}`} type="submit" disabled={entry.saving || isPaid}>
            {entry.saving || isPaid ? "Menyimpan" : `Bayar ${formatRupiah(amount)}`}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
