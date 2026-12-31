type Store = "snapshots" | "queue";

/** Satu database untuk semua data di HP. Koneksinya langsung ditutup, supaya tab lain bisa menaikkan versinya. */
export async function withStore<T>(name: Store, mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("sisain", 2);
    request.onupgradeneeded = () => {
      const { objectStoreNames } = request.result;
      if (!objectStoreNames.contains("snapshots")) request.result.createObjectStore("snapshots");
      if (!objectStoreNames.contains("queue")) request.result.createObjectStore("queue", { keyPath: ["userId", "entry.id"] });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(name, mode);
      const request = run(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}
