"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { LedgerReply, LedgerSnapshot } from "@/domain/ledger-reply";
import { deleteSnapshot, loadSnapshot, saveSnapshot } from "./snapshot-store";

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
const listeners = new Set<() => void>();

function update(changes: Partial<LedgerView>) {
  view = { ...view, ...changes };
  listeners.forEach((listener) => listener());
}

async function read(userId: string): Promise<void> {
  update({ reading: true, failed: false });
  if (!view.snapshot) {
    const saved = await loadSnapshot(userId);
    if (owner === userId && saved && !view.snapshot) update({ snapshot: saved });
  }
  try {
    const response = await fetch("/api/sheet/ledger", { method: "POST", signal: AbortSignal.timeout(60_000) });
    const reply = response.status === 401 ? { state: "signed-out" as const } : ((await response.json()) as LedgerReply | { error: string });
    if (owner !== userId) return;
    if ("error" in reply) {
      if (reply.error !== "disconnected") throw new Error(reply.error);
      update({ gate: { state: "disconnected" }, reading: false });
    } else if (reply.state === "ready") {
      const { spreadsheetId, ledger, readAt } = reply;
      const snapshot = { spreadsheetId, ledger, readAt };
      checkedAt = Date.now();
      update({ snapshot, gate: null, reading: false });
      await saveSnapshot(userId, snapshot);
    } else {
      update({ gate: reply, reading: false });
    }
  } catch {
    if (owner === userId) update({ reading: false, failed: true });
  }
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
  await deleteSnapshot(userId);
}
