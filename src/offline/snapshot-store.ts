import type { LedgerSnapshot } from "@/domain/ledger-reply";

const STORE = "snapshots";

/** Satu data tersimpan per pengguna, karena satu HP bisa dipakai dua akun. */
async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("sisain", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

/** Data tersimpan hanya mempercepat tampilan, jadi kegagalannya tidak boleh menghentikan app. */
export const loadSnapshot = (userId: string): Promise<LedgerSnapshot | undefined> =>
  withStore<LedgerSnapshot | undefined>("readonly", (store) => store.get(userId)).then(
    // Data dari versi app sebelum zona waktu ikut disimpan dibaca ulang dari Sheet.
    (saved) => (saved?.timeZone ? saved : undefined),
    () => undefined,
  );
export const saveSnapshot = (userId: string, snapshot: LedgerSnapshot): Promise<void> =>
  withStore("readwrite", (store) => store.put(snapshot, userId)).then(() => {}, () => {});
/** Dipakai saat tidak ada sesi, jadi data semua akun di HP ini dibersihkan. */
export const clearSnapshots = (): Promise<void> => withStore("readwrite", (store) => store.clear()).then(() => {}, () => {});
export const deleteSnapshot = (userId: string): Promise<void> =>
  withStore("readwrite", (store) => store.delete(userId)).then(() => {}, () => {});
