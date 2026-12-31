import type { QueuedEntry } from "@/domain/queue";
import { withStore } from "./database";

const ofUser = (userId: string) => IDBKeyRange.bound([userId], [userId, []]);

/** Gagal berarti catatannya belum tersimpan di HP, jadi kegagalannya harus sampai ke pemanggil. */
export const putQueued = (item: QueuedEntry): Promise<void> => withStore("queue", "readwrite", (store) => store.put(item)).then(() => {});
export const removeQueued = (userId: string, id: string): Promise<void> => withStore("queue", "readwrite", (store) => store.delete([userId, id])).then(() => {}, () => {});
export const loadQueue = (userId: string): Promise<QueuedEntry[]> =>
  withStore<QueuedEntry[]>("queue", "readonly", (store) => store.getAll(ofUser(userId))).then((items) => items.sort((a, b) => a.queuedAt - b.queuedAt), () => []);
export const deleteQueue = (userId: string): Promise<void> => withStore("queue", "readwrite", (store) => store.delete(ofUser(userId))).then(() => {}, () => {});
