"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { draftOf } from "@/domain/edit-entry";
import { liquidAccounts } from "@/domain/entry-choices";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { useSavedLedger } from "@/offline/use-ledger";
import { ExpenseFields } from "../../catat/expense-screen";
import { TransferFields } from "../../transfer-form";
import { IncomeFields } from "../../uang-masuk/income-screen";
import { findEvent, openedTransaction } from "../opened";
import { ConflictSheet } from "./conflict-sheet";
import { useEdit, type Original } from "./use-edit";

const BACK = "/app/transaksi";
const texts = { title: "Ubah transaksi", submit: "Simpan perubahan", back: BACK };

function originalOf(snapshot: LedgerSnapshot | null): Original | null {
  const opened = snapshot && openedTransaction(snapshot);
  const rows = opened && findEvent(snapshot, [opened.id]);
  const draft = rows && draftOf(rows, snapshot.ledger.accounts);
  return draft ? { rows, draft } : null;
}

export function EditScreen() {
  const router = useRouter();
  const snapshot = useSavedLedger();
  // Diambil sekali, supaya data terbaru yang datang di belakang tidak dianggap sudah dilihat pengguna.
  const [original] = useState(() => originalOf(snapshot));
  const isReady = snapshot !== null && original !== null;
  useEffect(() => {
    if (!isReady) router.replace(BACK);
  }, [isReady, router]);
  return isReady ? <EditForm snapshot={snapshot} original={original} /> : null;
}

function EditForm({ snapshot, original }: { snapshot: LedgerSnapshot; original: Original }) {
  const { entry, save, conflict, closeConflict, keepSheet, keepMine } = useEdit(snapshot, original);
  const { draft } = original;
  const accounts = liquidAccounts(snapshot.ledger.accounts);
  return (
    <>
      {draft.kind === "expense" && <ExpenseFields {...texts} snapshot={snapshot} entry={entry} initial={draft} onSubmit={save} />}
      {draft.kind === "income" && <IncomeFields {...texts} submit={() => texts.submit} snapshot={snapshot} entry={entry} initial={draft} onSubmit={({ kind, amount, category, to, note, startsPeriod }) => save({ kind, amount, category, to, note, startsPeriod })} />}
      {draft.kind === "transfer" && (
        <TransferFields
          {...texts}
          entry={entry}
          initial={draft}
          sources={accounts}
          targets={accounts}
          feeHint="Dicatat sebagai pengeluaran."
          info="Uangnya hanya pindah tempat, jadi tidak dihitung sebagai pengeluaran."
          onSubmit={(changed) => save({ ...changed, kind: "transfer" })}
        />
      )}
      {conflict && <ConflictSheet conflict={conflict} onClose={closeConflict} onSheet={keepSheet} onMine={keepMine} />}
    </>
  );
}
