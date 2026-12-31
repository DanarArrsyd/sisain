"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import buttons from "@/components/button.module.css";
import { ChoiceChips } from "@/components/choice-chips";
import { DateInput, SelectInput, TextInput } from "@/components/field";
import { liquidAccounts } from "@/domain/entry-choices";
import { history } from "@/domain/history";
import type { Ledger } from "@/domain/ledger";
import styles from "./filter-sheet.module.css";
import { clearFilter, rangeOf, type HistoryFilter } from "./history-filter";

const BY_MONTH = "Per bulan";
const BY_PERIOD = "Periode gajian";
const BY_DATE = "Pilih tanggal";
const ALL_ACCOUNTS = "Semua akun";
const ALL_CATEGORIES = "Semua kategori";

function dateProblem({ from, to }: { from: string; to: string }): string | undefined {
  if (!from || !to) return "Isi tanggal Dari dan Sampai.";
  return from > to ? "Tanggal Dari tidak boleh setelah tanggal Sampai." : undefined;
}

type Props = { ledger: Ledger; filter: HistoryFilter; today: string; onApply: (filter: HistoryFilter) => void; onClose: () => void };

/** Perubahannya baru dipakai setelah tombol Tampilkan disentuh. */
export function FilterSheet({ ledger, filter, today, onApply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(filter);
  useEffect(() => dialog.current?.showModal(), []);

  const change = (changes: Partial<HistoryFilter>) => setDraft({ ...draft, ...changes });
  const range = rangeOf(draft, ledger, today);
  const problem = draft.dates ? dateProblem(draft.dates) : undefined;
  const count = problem ? 0 : history(ledger, { ...draft, ...range }).count;
  const categories = [...new Set(ledger.categories.map(({ name }) => name))];

  function apply(event: FormEvent) {
    event.preventDefault();
    if (problem) return;
    onApply(draft);
    dialog.current?.close();
  }

  return (
    <BottomSheet
      ref={dialog}
      title="Filter"
      dismissible
      onClose={onClose}
      action={
        <button className={styles.clear} type="button" onClick={() => setDraft(clearFilter(draft))}>
          Hapus filter
        </button>
      }
    >
      <form className={styles.form} onSubmit={apply}>
        <TextInput label="Cari" placeholder="Nama atau catatan" value={draft.search} maxLength={200} onChange={(search) => change({ search })} />
        <ChoiceChips
          label="Rentang"
          options={[BY_MONTH, BY_PERIOD, BY_DATE]}
          value={draft.dates ? BY_DATE : draft.period ? BY_PERIOD : BY_MONTH}
          onChange={(value) => {
            if (value === BY_DATE) change({ dates: draft.dates ?? { from: range.from, to: range.to < today ? range.to : today } });
            else change({ dates: null, period: value === BY_PERIOD ? (draft.period ?? { from: null }) : null });
          }}
        />
        {draft.dates && (
          <>
            <div className={styles.dates}>
              <DateInput label="Dari" value={draft.dates.from} max={today} onChange={(from) => change({ dates: { ...draft.dates!, from } })} />
              <DateInput label="Sampai" value={draft.dates.to} max={today} onChange={(to) => change({ dates: { ...draft.dates!, to } })} />
            </div>
            {problem && (
              <p className={styles.problem} role="alert">
                {problem}
              </p>
            )}
          </>
        )}
        <ChoiceChips
          label="Akun"
          options={[ALL_ACCOUNTS, ...liquidAccounts(ledger.accounts)]}
          value={draft.account ?? ALL_ACCOUNTS}
          onChange={(value) => change({ account: value === ALL_ACCOUNTS ? null : value })}
        />
        <div className={styles.category}>
          <SelectInput
            label="Kategori"
            options={[ALL_CATEGORIES, ...categories]}
            value={draft.category ?? ALL_CATEGORIES}
            onChange={(value) => change({ category: value === ALL_CATEGORIES ? null : value })}
          />
        </div>
        <div className={styles.apply}>
          <button className={buttons.primary} type="submit" disabled={Boolean(problem)}>
            Tampilkan {count} transaksi
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
