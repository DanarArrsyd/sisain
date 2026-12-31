"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { todayIn, timeIn } from "@/domain/date";
import { checkEdit, draftOf, editedRows, type EditDraft } from "@/domain/edit-entry";
import { balances, type Transaction } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import type { EntryField } from "@/domain/new-entry";
import { currentLedger, editEntry } from "@/offline/use-ledger";
import type { Draft as EntryDraft, EntryState, Failure } from "../../entry-form";
import { findEvent, leaveNotice, type Notice } from "../opened";

export type Original = { rows: Transaction[]; draft: EditDraft };
export type Conflict = { sheet: Original; mine: EditDraft };

/** Isian form tanpa tanggalnya, yang disimpan terpisah. */
type Draft = EditDraft extends infer E ? (E extends EditDraft ? Omit<E, "date" | "time"> : never) : never;

const nowIn = (timeZone: string) => {
  const now = new Date();
  return `${todayIn(timeZone, now)}T${timeIn(timeZone, now)}`;
};

/** Pasangan useEntry untuk mengubah. Isi yang terakhir dilihat ikut dikirim, supaya perubahan di Sheet tidak tertimpa diam-diam. */
export function useEdit(snapshot: LedgerSnapshot, original: Original) {
  const router = useRouter();
  const { rows, draft: first } = original;
  const dateOnly = first.time === null;
  const [when, setWhen] = useState<string | undefined>(dateOnly ? first.date : `${first.date}T${first.time}`);
  const [saving, setSaving] = useState(false);
  const [invalid, setInvalid] = useState<{ field: EntryField; problem: string }>();
  const [failure, setFailure] = useState<Failure>();
  const [conflict, setConflict] = useState<Conflict | null>(null);

  function leave(notice: Notice | null) {
    leaveNotice(notice);
    router.back();
  }

  function showProblem(problem: typeof invalid) {
    setInvalid(problem);
    if (problem) requestAnimationFrame(() => document.querySelector('form [role="alert"], form [aria-invalid="true"]')?.scrollIntoView({ block: "center" }));
  }

  async function send(draft: EditDraft, seen: Transaction[]) {
    if (saving) return;
    const { accounts, categories } = snapshot.ledger;
    const checked = checkEdit(seen, draft, { today: todayIn(snapshot.timeZone, new Date()), accounts, categories });
    setFailure(undefined);
    showProblem(checked.ok ? undefined : checked);
    if (!checked.ok) return;

    setSaving(true);
    const outcome = await editEntry({ seen, draft });
    setSaving(false);
    if (outcome === "saved") return leave("saved");
    if (outcome === "closed") return router.replace("/app");
    if (typeof outcome === "string") return setFailure(outcome);
    if ("invalid" in outcome) return showProblem({ field: outcome.invalid, problem: outcome.problem });
    if (outcome.mismatch !== "different") return leave(outcome.mismatch);
    const latest = currentLedger();
    const current = latest && findEvent(latest, seen.map(({ id }) => id));
    const sheetDraft = current && draftOf(current, latest.ledger.accounts);
    // Versi di Sheet tidak bisa lagi diubah lewat form ini, misalnya jenisnya sudah diganti.
    if (!current || sheetDraft?.kind !== draft.kind) return leave("different");
    setConflict({ sheet: { rows: current, draft: sheetDraft }, mine: draft });
  }

  const withMoment = (draft: Draft | EntryDraft): EditDraft => {
    const [date = "", time = ""] = (when ?? "").split("T");
    return { ...draft, date, time: dateOnly ? null : time.slice(0, 5) } as EditDraft;
  };

  const entry: EntryState = {
    dateOnly,
    when,
    setWhen,
    now: () => nowIn(snapshot.timeZone),
    saving,
    failure,
    problem: (field) => (invalid?.field === field ? invalid.problem : undefined),
    clearProblem: () => setInvalid(undefined),
    /** Saldo semua akun kalau baris lamanya diganti dengan isian ini. */
    after: (draft) => {
      const ids = new Set(rows.map(({ id }) => id));
      const others = snapshot.ledger.transactions.filter(({ id }) => !ids.has(id));
      return balances(snapshot.ledger.accounts, [...others, ...editedRows(rows, withMoment(draft))]);
    },
  };

  return {
    entry,
    save: (draft: Draft) => void send(withMoment(draft), rows),
    conflict,
    closeConflict: () => setConflict(null),
    keepSheet: () => leave(null),
    /** Diperiksa lagi terhadap versi Sheet yang baru saja dilihat pengguna. */
    keepMine: () => {
      if (!conflict) return;
      setConflict(null);
      void send(conflict.mine, conflict.sheet.rows);
    },
  };
}
