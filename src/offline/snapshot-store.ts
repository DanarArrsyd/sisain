import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { withStore } from "./database";

/** Data tersimpan hanya mempercepat tampilan, jadi kegagalannya tidak boleh menghentikan app. */
export const loadSnapshot = (userId: string): Promise<LedgerSnapshot | undefined> =>
  withStore<LedgerSnapshot | undefined>("snapshots", "readonly", (store) => store.get(userId)).then(
    // Data dari versi app sebelum zona waktu ikut disimpan dibaca ulang dari Sheet.
    // Perkiraan gajian dan tagihan belum ada di data dari versi app sebelum tahap 3.
    (saved) => (saved?.timeZone ? { ...saved, ledger: { ...saved.ledger, nextPayday: saved.ledger.nextPayday ?? null, bills: saved.ledger.bills ?? [] } } : undefined),
    () => undefined,
  );
export const saveSnapshot = (userId: string, snapshot: LedgerSnapshot): Promise<void> =>
  withStore("snapshots", "readwrite", (store) => store.put(snapshot, userId)).then(() => {}, () => {});
/** Dipakai saat tidak ada sesi, jadi data semua akun di HP ini dibersihkan. */
export const clearSnapshots = (): Promise<void> => withStore("snapshots", "readwrite", (store) => store.clear()).then(() => {}, () => {});
export const deleteSnapshot = (userId: string): Promise<void> =>
  withStore("snapshots", "readwrite", (store) => store.delete(userId)).then(() => {}, () => {});
/** Tanpa internet, sesi tidak bisa ditanyakan ke server. Hanya akun yang terakhir masuk yang datanya masih ada. */
export const savedUser = (): Promise<string | undefined> =>
  withStore("snapshots", "readonly", (store) => store.getAllKeys()).then((keys) => (keys.length === 1 ? String(keys[0]) : undefined), () => undefined);
