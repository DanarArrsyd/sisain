"use client";

import { useSyncExternalStore } from "react";
import { everything, type HistoryQuery } from "@/domain/history";

export type HistoryFilter = Omit<HistoryQuery, "from" | "to"> & {
  /** Null berarti bulan ini. */
  month: string | null;
  /** Menggantikan bulan selama terisi. */
  dates: { from: string; to: string } | null;
  /** Jumlah kejadian yang sudah dimuat, supaya tetap sama setelah kembali dari detail. */
  limit: number;
};
export const PAGE = 50;
export const noFilter: HistoryFilter = { ...everything, month: null, dates: null, limit: PAGE };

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
