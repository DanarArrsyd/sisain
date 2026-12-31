"use client";

import { useSyncExternalStore } from "react";
import { monthOf, monthRange } from "@/domain/date";
import { everything, type HistoryQuery } from "@/domain/history";
import type { Ledger } from "@/domain/ledger";
import { periods, type Period } from "@/domain/period";

export type HistoryFilter = Omit<HistoryQuery, "from" | "to"> & {
  /** Null berarti bulan ini. */
  month: string | null;
  /** Menggantikan bulan selama terisi. Tanggal mulai null berarti periode yang sedang berjalan. */
  period: { from: string | null } | null;
  /** Menggantikan bulan dan periode selama terisi. */
  dates: { from: string; to: string } | null;
  /** Jumlah kejadian yang sudah dimuat, supaya tetap sama setelah kembali dari detail. */
  limit: number;
};
export const PAGE = 50;
export const noFilter: HistoryFilter = { ...everything, month: null, period: null, dates: null, limit: PAGE };

/** Periode yang sudah tidak ada, misalnya karena gajinya dihapus, kembali ke periode yang sedang berjalan. */
export function chosenPeriod({ period }: HistoryFilter, ledger: Ledger, today: string): { all: Period[]; index: number } {
  const all = periods(ledger, today);
  const index = all.findIndex(({ from }) => from === period?.from);
  return { all, index: index < 0 ? all.length - 1 : index };
}

export function rangeOf(filter: HistoryFilter, ledger: Ledger, today: string): Period {
  if (filter.dates) return filter.dates;
  if (!filter.period) return monthRange(filter.month ?? monthOf(today));
  const { all, index } = chosenPeriod(filter, ledger, today);
  return all[index]!;
}

/** Bulan atau periode yang sedang dilihat tetap, sedangkan tanggal pilihan sendiri kembali ke bulan ini. */
export const clearFilter = ({ month, period, dates }: HistoryFilter): HistoryFilter => (dates ? noFilter : { ...noFilter, month, period });

/**
 * Hanya di memori, supaya nama akun dan kata pencarian tidak ikut ke alamat halaman, log server, atau penyimpanan HP.
 * Pemiliknya dicatat, jadi akun lain di HP yang sama selalu mulai tanpa filter.
 */
let current: { userId: string | null; filter: HistoryFilter } = { userId: null, filter: noFilter };
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function setHistoryFilter(userId: string, filter: HistoryFilter) {
  current = { userId, filter };
  listeners.forEach((listener) => listener());
}

/** Dipanggil link yang membuka Riwayat, supaya filter dari kunjungan sebelumnya tidak terbawa. */
export const startHistory = (userId: string | null = null, account: string | null = null) => {
  current = { userId, filter: { ...noFilter, account } };
};

export const useHistoryFilter = (userId: string): HistoryFilter =>
  useSyncExternalStore(
    subscribe,
    () => (current.userId === userId ? current.filter : noFilter),
    () => noFilter,
  );
