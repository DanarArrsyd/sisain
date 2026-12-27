"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { LedgerReply, LedgerSnapshot, OwnedReply } from "@/domain/ledger-reply";
import { clearSnapshots, deleteSnapshot, loadSnapshot, saveSnapshot } from "./snapshot-store";

const FRESH_MS = 60_000;

type Gate = Exclude<LedgerReply, { state: "ready" }> | { state: "disconnected" | "signed-out" };
export type LedgerView = {
  snapshot: LedgerSnapshot | null;
  /** Keadaan yang menggantikan Beranda, misalnya Sheet ada di Sampah. */
  gate: Gate | null;
  reading: boolean;
  failed: boolean;
};

const initial: LedgerView = { snapshot: null, gate: null, reading: true, failed: false };
let owner: string | null = null;
let view = initial;
let running: Promise<void> | null = null;
let checkedAt = 0;
/** Bertambah setiap data dibuang, supaya jawaban yang masih di jalan tidak ditampilkan atau disimpan. */
let generation = 0;
const listeners = new Set<() => void>();

function update(changes: Partial<LedgerView>) {
  view = { ...view, ...changes };
  listeners.forEach((listener) => listener());
}

const CHANNEL = "sisain-session";

/** Sesinya habis, diakhiri, atau sudah berganti akun. Data akun ini tidak boleh tersisa di layar maupun di HP. */
async function dropUser(userId: string): Promise<void> {
  generation++;
  checkedAt = 0;
  update({ snapshot: null, gate: { state: "signed-out" }, reading: false, failed: false });
  await deleteSnapshot(userId);
}

async function read(userId: string): Promise<void> {
  const started = generation;
  const outdated = () => owner !== userId || generation !== started;
  update({ reading: true, failed: false });
  if (!view.snapshot) {
    const saved = await loadSnapshot(userId);
    if (!outdated() && saved && !view.snapshot) update({ snapshot: saved });
  }
  try {
    const response = await fetch("/api/sheet/ledger", { method: "POST", signal: AbortSignal.timeout(60_000) });
    const reply = response.status === 401 ? null : ((await response.json()) as OwnedReply);
    if (outdated()) return;
    if (!reply || reply.userId !== userId) return await dropUser(userId);
    if ("error" in reply) {
      if (reply.error !== "disconnected") throw new Error(reply.error);
      update({ gate: { state: "disconnected" }, reading: false });
    } else if (reply.state === "ready") {
      const { spreadsheetId, ledger, readAt } = reply;
      const snapshot = { spreadsheetId, ledger, readAt };
      checkedAt = Date.now();
      update({ snapshot, gate: null, reading: false });
      await saveSnapshot(userId, snapshot);
      // Pengguna bisa keluar di tab lain tepat saat data sedang ditulis.
      if (outdated()) await deleteSnapshot(userId);
    } else {
      update({ gate: reply, reading: false });
    }
  } catch {
    if (!outdated()) update({ reading: false, failed: true });
  }
}

// Didengar selama tab hidup, bukan hanya saat Beranda terbuka, karena pembacaan bisa masih berjalan di layar lain.
if (typeof window !== "undefined") {
  new BroadcastChannel(CHANNEL).onmessage = () => {
    if (owner) void dropUser(owner);
  };
}

function refresh(userId: string, force: boolean): Promise<void> {
  if (running) return running;
  if (!force && !view.gate && !view.failed && checkedAt > 0 && Date.now() - checkedAt < FRESH_MS) return Promise.resolve();
  running = read(userId).finally(() => {
    running = null;
  });
  return running;
}

/** Dibaca saat app dibuka, kembali ke depan, atau diminta. Tidak ada polling. */
export function useLedger(userId: string): LedgerView & { reload: () => void } {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (owner === userId ? view : initial),
    () => initial,
  );

  useEffect(() => {
    if (owner !== userId) {
      owner = userId;
      view = initial;
      checkedAt = 0;
      running = null;
    }
    void refresh(userId, false);
    const onVisible = () => document.visibilityState === "visible" && void refresh(userId, false);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      // Keadaan seperti "saldo belum diisi" bisa berubah di layar lain, jadi tidak boleh dipakai lagi saat kembali.
      if (view.gate) view = { ...view, gate: null, reading: true };
      if (!view.snapshot) checkedAt = 0;
    };
  }, [userId]);

  return { ...current, reload: () => void refresh(userId, true) };
}

export async function forgetUser(userId: string): Promise<void> {
  owner = null;
  view = initial;
  checkedAt = 0;
  generation++;
  await deleteSnapshot(userId);
}

/** Dipanggil layar masuk. Tidak ada sesi, jadi data di HP dibersihkan dan tab lain ikut keluar. */
export async function forgetEveryone(): Promise<void> {
  owner = null;
  view = initial;
  checkedAt = 0;
  generation++;
  await clearSnapshots();
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("signed-out");
  channel.close();
}
