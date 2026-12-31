"use client";

import { useLayoutEffect } from "react";
import type { Transaction } from "@/domain/ledger";
import { groupEvents } from "@/domain/history";
import type { LedgerSnapshot, Mismatch } from "@/domain/ledger-reply";

type Origin = "/app" | "/app/riwayat";
export type Notice = "saved" | Mismatch;
type Opened = { spreadsheetId: string; id: string; origin: Origin; notice: Notice | null };

/** Hanya di memori, seperti filter Riwayat. Terikat ke spreadsheet, jadi tidak pernah terbaca untuk akun lain. */
let opened: Opened | null = null;
let scroll: { origin: Origin; top: number } | null = null;

export function openTransaction({ spreadsheetId }: LedgerSnapshot, id: string, origin: Origin) {
  opened = { spreadsheetId, id, origin, notice: null };
  scroll = { origin, top: window.scrollY };
}

export const openedTransaction = ({ spreadsheetId }: LedgerSnapshot): Opened | null => (opened?.spreadsheetId === spreadsheetId ? opened : null);

/** Pesan yang ditampilkan detail setelah form ubah ditutup. */
export function leaveNotice(notice: Notice | null) {
  if (opened) opened = { ...opened, notice };
}

/** Satu kejadian utuh, juga kalau yang disentuh hanya baris biayanya. */
export const findEvent = ({ ledger }: LedgerSnapshot, ids: readonly (string | null)[]): Transaction[] | undefined =>
  groupEvents(ledger.transactions).find((rows) => rows.some(({ id }) => id !== null && ids.includes(id)));

/** Mengembalikan posisi gulir sekali, setelah daftarnya tampil lagi. */
export function ReturnScroll({ to }: { to: Origin }) {
  useLayoutEffect(() => {
    if (scroll?.origin === to) window.scrollTo(0, scroll.top);
    scroll = null;
  }, [to]);
  return null;
}
