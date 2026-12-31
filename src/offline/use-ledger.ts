"use client";

import { useEffect, useSyncExternalStore } from "react";
import { FORM_OWNER_HEADER, type LedgerReply, type LedgerSnapshot, type Mismatch, type OwnedReply, type SaveReply } from "@/domain/ledger-reply";
import type { DeleteRequest, EditRequest } from "@/domain/edit-entry";
import type { BillEditRequest, BillField, NewBill } from "@/domain/bills";
import type { NewAccount, NewAccountField } from "@/domain/new-account";
import type { Entry, EntryField } from "@/domain/new-entry";
import { isUnsent, refusal, withQueue, type QueuedEntry } from "@/domain/queue";
import { deleteQueue, loadQueue, putQueued, removeQueued } from "./queue-store";
import { clearSnapshots, deleteSnapshot, loadSnapshot, savedUser, saveSnapshot } from "./snapshot-store";

const FRESH_MS = 60_000;

type Gate = Exclude<LedgerReply, { state: "ready" }> | { state: "disconnected" | "signed-out" };
type State = {
  /** Isi Sheet menurut pembacaan terakhir, tanpa antrean. */
  sheet: LedgerSnapshot | null;
  queue: QueuedEntry[];
  /** Keadaan yang menggantikan Beranda, misalnya Sheet ada di Sampah. */
  gate: Gate | null;
  reading: boolean;
  sending: boolean;
  failed: "google" | "offline" | null;
};
export type LedgerView = Omit<State, "sheet"> & {
  /** Isi Sheet ditambah catatan yang belum terkirim. */
  snapshot: LedgerSnapshot | null;
  pending: ReadonlySet<string>;
};

const initial: State & LedgerView = { sheet: null, snapshot: null, queue: [], pending: new Set(), gate: null, reading: true, sending: false, failed: null };
let owner: string | null = null;
let view = initial;
let running: Promise<void> | null = null;
let checkedAt = 0;
/** Bertambah setiap data dibuang, supaya jawaban yang masih di jalan tidak ditampilkan atau disimpan. */
let generation = 0;
/** Bertambah setiap catatan tersimpan, supaya pembacaan yang dimulai sebelumnya tidak menghapusnya dari layar. */
let saves = 0;
const listeners = new Set<() => void>();

function update(changes: Partial<State>) {
  view = { ...view, ...changes };
  if ("sheet" in changes || "queue" in changes) {
    const merged = view.sheet && withQueue(view.sheet.ledger, view.queue);
    view.snapshot = view.sheet && merged ? { ...view.sheet, ledger: merged.ledger } : null;
    view.pending = merged?.pending ?? new Set();
  }
  listeners.forEach((listener) => listener());
}

function reset(userId: string | null) {
  owner = userId;
  view = initial;
  checkedAt = 0;
  running = null;
}

const CHANNEL = "sisain-session";

/**
 * Sesinya habis, diakhiri, atau sudah berganti akun. Data akun ini tidak boleh tersisa di layar maupun di HP.
 * Antreannya tetap ada tanpa ditampilkan, dan dikirim setelah akun yang sama masuk lagi.
 */
async function dropUser(userId: string): Promise<void> {
  generation++;
  checkedAt = 0;
  update({ sheet: null, queue: [], gate: { state: "signed-out" }, reading: false, failed: null });
  await deleteSnapshot(userId);
}

async function keep(userId: string, { spreadsheetId, ledger, readAt, timeZone }: LedgerSnapshot, changes: Partial<State>): Promise<void> {
  const started = generation;
  const sheet = { spreadsheetId, ledger, readAt, timeZone };
  checkedAt = Date.now();
  update({ sheet, gate: null, failed: null, ...changes });
  await saveSnapshot(userId, sheet);
  // Pengguna bisa keluar di tab lain tepat saat data sedang ditulis.
  if (owner !== userId || generation !== started) await deleteSnapshot(userId);
}

let queueLoads = 0;
/** Antrean di HP yang menjadi acuan, karena tab lain juga bisa mengubahnya. */
async function syncQueue(userId: string): Promise<void> {
  const load = ++queueLoads;
  const started = generation;
  const queue = await loadQueue(userId);
  if (load === queueLoads && owner === userId && generation === started) update({ queue });
}

/** Menampilkan yang sudah ada di HP sebelum bertanya ke server. */
async function restore(userId: string): Promise<void> {
  const started = generation;
  const [saved] = await Promise.all([view.sheet ? undefined : loadSnapshot(userId), syncQueue(userId)]);
  if (owner === userId && generation === started && saved && !view.sheet) update({ sheet: saved });
}

/** Fetch hanya melempar TypeError kalau servernya tidak bisa dihubungi. */
const failureOf = (error: unknown) => (error instanceof TypeError ? "offline" : "google");

async function read(userId: string): Promise<void> {
  const started = generation;
  const savesBefore = saves;
  const outdated = () => owner !== userId || generation !== started;
  update({ reading: true, failed: null });
  try {
    const response = await fetch("/api/sheet/ledger", { method: "POST", headers: { [FORM_OWNER_HEADER]: userId }, signal: AbortSignal.timeout(60_000) });
    const reply = response.status === 401 ? null : ((await response.json()) as OwnedReply);
    if (outdated()) return;
    if (!reply || reply.userId !== userId) return await dropUser(userId);
    if ("error" in reply) {
      if (reply.error !== "disconnected") throw new Error(reply.error);
      update({ gate: { state: "disconnected" }, reading: false, failed: null });
    } else if (reply.state === "ready") {
      if (saves !== savesBefore) return await read(userId);
      await keep(userId, reply, { reading: false });
    } else {
      update({ gate: reply, reading: false, failed: null });
    }
  } catch (error) {
    if (!outdated()) update({ reading: false, failed: failureOf(error) });
  }
}

type Outcome<Field extends string> = "saved" | "closed" | "busy" | "conflict" | "google" | "offline" | { invalid: Field; problem: string };
type SendOutcome = Outcome<EntryField>;

const BUSY_ATTEMPTS = 6;
const BUSY_DELAY_MS = 1_500;

/** Aman diulang dengan isi yang sama. "closed" berarti layar berikutnya ditentukan Beranda. */
async function post<Field extends string>(userId: string, url: string, body: object): Promise<Outcome<Field> | { mismatch: Mismatch }> {
  const started = generation;
  const outdated = () => owner !== userId || generation !== started;
  // Kalau hasilnya tidak pasti, Beranda harus membaca Sheet lagi.
  checkedAt = 0;
  try {
    for (let attempt = 1; ; attempt++) {
      const response: Response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", [FORM_OWNER_HEADER]: userId },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(60_000),
      });
      const reply = response.status === 401 ? null : ((await response.json()) as SaveReply<Field> & { userId: string });
      if (outdated()) return "closed";
      if (!reply || reply.userId !== userId) {
        await dropUser(userId);
        return "closed";
      }
      if ("invalid" in reply) return { invalid: reply.invalid, problem: reply.problem };
      if ("state" in reply) {
        saves++;
        await keep(userId, reply, {});
        return reply.state === "ready" ? "saved" : { mismatch: reply.mismatch };
      }
      if (reply.error === "not-ready" || reply.error === "disconnected") return "closed";
      if (reply.error !== "busy" || attempt === BUSY_ATTEMPTS) return reply.error;
      await new Promise((resolve) => setTimeout(resolve, BUSY_DELAY_MS));
      if (outdated()) return "closed";
    }
  } catch (error) {
    return failureOf(error);
  }
}

/** Mismatch hanya dijawab saat mengubah atau menghapus, jadi di sini artinya sama dengan konflik. */
async function add<Field extends string>(userId: string, url: string, body: object): Promise<Outcome<Field>> {
  const outcome = await post<Field>(userId, url, body);
  return typeof outcome === "object" && "mismatch" in outcome ? "conflict" : outcome;
}

const send = (userId: string, entry: Entry) => add<EntryField>(userId, "/api/sheet/entry", entry);

/** Queued berarti sudah aman di HP. "queued-offline" kalau penyebabnya tidak ada internet. */
export type SaveOutcome = SendOutcome | "queued" | "queued-offline";
/** Form yang masih menunggu hasil catatannya. */
const waiting = new Map<string, (outcome: SaveOutcome) => void>();
const CONFLICT = "Sudah ada di Sheet dengan isi yang berbeda.";

/** Dikirim berurutan. Yang ditolak dilewati, dan yang gagal menghentikan antrean sampai pemicu berikutnya. */
async function sendQueue(userId: string): Promise<void> {
  const started = generation;
  const tried = new Set<string>();
  update({ sending: true });
  try {
    for (;;) {
      // Dibaca ulang setiap kali, karena tab lain bisa sudah mengirimnya.
      const item = (await loadQueue(userId)).find((queued) => isUnsent(queued) && !tried.has(queued.entry.id));
      if (!item || owner !== userId || generation !== started) return;
      const { id } = item.entry;
      tried.add(id);
      const outcome = await send(userId, item.entry);
      const form = waiting.get(id);
      if (outcome === "saved") {
        await removeQueued(userId, id);
        await syncQueue(userId);
        form?.("saved");
      } else if (outcome === "conflict" || typeof outcome === "object") {
        // Form yang masih terbuka menampilkan sendiri alasannya, dan isinya bisa langsung dibetulkan.
        if (form) await removeQueued(userId, id);
        else await putQueued({ ...item, problem: typeof outcome === "object" ? refusal(item.entry, outcome.invalid, outcome.problem) : CONFLICT }).catch(() => {});
        await syncQueue(userId);
        form?.(outcome);
      } else {
        if (outcome === "offline" || outcome === "google") update({ failed: outcome });
        // Catatan sesudahnya juga tidak dikirim sekarang, jadi form-nya tidak perlu menunggu.
        waiting.forEach((resolve) => resolve(outcome === "offline" ? "queued-offline" : "queued"));
        return;
      }
    }
  } finally {
    update({ sending: false });
  }
}

let flushing: Promise<void> | null = null;
let wanted = false;

/** Selalu untuk akun yang sedang tampil, karena akunnya bisa berganti saat pengiriman berjalan. */
function flush(): Promise<void> {
  wanted = true;
  const run = async () => {
    try {
      while (wanted) {
        wanted = false;
        // Tanpa Web Locks, dua tab bisa mengirim bersamaan. Hasilnya tetap satu baris, karena server mengenali ID-nya.
        const sendOwn = async () => {
          if (owner) await sendQueue(owner);
        };
        await (navigator.locks ? navigator.locks.request("sisain-queue", sendOwn) : sendOwn());
      }
    } finally {
      flushing = null;
    }
  };
  flushing ??= run();
  return flushing;
}

const FORM_WAIT_MS = 5_000;

/** Disimpan di HP dulu, baru dikirim. Lewat dari batas tunggu, pengirimannya lanjut di belakang. */
export async function submitEntry(entry: Entry): Promise<SaveOutcome> {
  const userId = owner;
  if (!userId) return "closed";
  try {
    await putQueued({ userId, entry, queuedAt: Date.now() });
  } catch {
    // HP menolak menyimpan, jadi hanya jawaban server yang bisa dipercaya.
    return send(userId, entry);
  }
  await syncQueue(userId);
  const outcome = await new Promise<SaveOutcome>((resolve) => {
    waiting.set(entry.id, resolve);
    setTimeout(() => resolve("queued"), FORM_WAIT_MS);
    void flush();
  });
  waiting.delete(entry.id);
  return outcome;
}

/**
 * Untuk yang bergantung pada saldo terbaru di Sheet, jadi tidak pernah masuk antrean.
 * "pending" berarti masih ada catatan yang belum terkirim, sehingga saldo di Sheet belum lengkap.
 */
export async function submitOnline(entry: Entry): Promise<SendOutcome | "pending"> {
  const userId = owner;
  if (!userId) return "closed";
  if (view.queue.some(isUnsent)) await flush();
  if ((await loadQueue(userId)).some(isUnsent)) return "pending";
  const outcome = await send(userId, entry);
  // Selisihnya dihitung ulang dari isi Sheet terbaru.
  if (typeof outcome === "object") await refresh(userId, true);
  return outcome;
}

/** Langsung ke server tanpa antrean, dan tidak bergantung pada catatan yang belum terkirim. */
export const submitNow = async (entry: Entry): Promise<SendOutcome> => (owner ? send(owner, entry) : "closed");
/** Tagihannya bisa sudah dibayar atau diubah di tempat lain, jadi penolakan diikuti pembacaan ulang. */
export async function payBill(entry: Entry): Promise<SendOutcome> {
  const outcome = await submitNow(entry);
  if (typeof outcome === "object" && owner) await refresh(owner, true);
  return outcome;
}
export const addBill = async (bill: NewBill): Promise<Outcome<BillField>> => (owner ? add<BillField>(owner, "/api/sheet/bill", bill) : "closed");
export const editBill = async (body: BillEditRequest): Promise<Outcome<BillField> | { mismatch: Mismatch }> => (owner ? post<BillField>(owner, "/api/sheet/bill/edit", body) : "closed");
export const savePayday = async (userId: string, date: string): Promise<Outcome<"payday">> => add<"payday">(userId, "/api/sheet/payday", { date });

export type AccountOutcome = Outcome<NewAccountField>;
export const addAccount = async (userId: string, account: NewAccount): Promise<AccountOutcome> => add<NewAccountField>(userId, "/api/sheet/account", account);

export type RewriteOutcome = SendOutcome | { mismatch: Mismatch };
/** Dibandingkan dengan isi Sheet terbaru, jadi butuh internet dan tidak pernah masuk antrean. */
async function rewrite(url: string, body: DeleteRequest | EditRequest): Promise<RewriteOutcome> {
  return owner ? post<EntryField>(owner, url, body) : "closed";
}
export const editEntry = (body: EditRequest) => rewrite("/api/sheet/entry/edit", body);
export const deleteEntry = (body: DeleteRequest) => rewrite("/api/sheet/entry/delete", body);

export async function retryQueued({ userId, entry, queuedAt }: QueuedEntry): Promise<void> {
  await putQueued({ userId, entry, queuedAt });
  await syncQueue(userId);
  await flush();
}

export async function discardQueued({ userId, entry }: QueuedEntry): Promise<void> {
  await removeQueued(userId, entry.id);
  await syncQueue(userId);
}

/** Termasuk yang ditolak, karena semuanya ikut hilang saat keluar. */
export const countQueued = async (userId: string): Promise<number> => (await loadQueue(userId)).length;

if (typeof window !== "undefined") {
  // Didengar selama tab hidup, bukan hanya saat Beranda terbuka, karena pembacaan bisa masih berjalan di layar lain.
  new BroadcastChannel(CHANNEL).onmessage = () => {
    if (owner) void dropUser(owner);
  };
  const wake = () => {
    if (owner && document.visibilityState === "visible" && view.queue.some(isUnsent)) void flush();
  };
  window.addEventListener("online", wake);
  document.addEventListener("visibilitychange", wake);
}

function refresh(userId: string, force: boolean): Promise<void> {
  running ??= (async () => {
    const isFresh = () => !force && !view.gate && !view.failed && checkedAt > 0 && Date.now() - checkedAt < FRESH_MS;
    if (!isFresh()) update({ reading: true });
    await restore(userId);
    if (owner === userId && view.queue.some(isUnsent)) await flush();
    if (owner !== userId || view.gate?.state === "signed-out") return;
    if (isFresh()) update({ reading: false });
    else await read(userId);
  })().finally(() => {
    running = null;
  });
  return running;
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Data yang sudah ada di layar sebelumnya, untuk form. Null kalau app belum membaca apa pun. */
export const useSavedLedger = (): LedgerSnapshot | null => useSyncExternalStore(subscribe, () => view.snapshot, () => null);

/** Isi terbaru di luar render, misalnya tepat setelah server menjawab. */
export const currentLedger = (): LedgerSnapshot | null => view.snapshot;

export const useSavedPending = (): ReadonlySet<string> => useSyncExternalStore(subscribe, () => view.pending, () => initial.pending);

/** Untuk halaman offline. Null kalau tidak ada data yang bisa ditampilkan. */
export async function openSaved(): Promise<string | null> {
  const userId = owner ?? (await savedUser());
  if (!userId) return null;
  if (owner !== userId) reset(userId);
  await restore(userId);
  return view.sheet ? userId : null;
}

/** Dibaca saat app dibuka, kembali ke depan, kembali online, atau diminta. Tidak ada polling. */
export function useLedger(userId: string): LedgerView & { reload: () => void } {
  const current = useSyncExternalStore(
    subscribe,
    () => (owner === userId ? view : initial),
    () => initial,
  );

  useEffect(() => {
    if (owner !== userId) reset(userId);
    void refresh(userId, false);
    const onVisible = () => document.visibilityState === "visible" && void refresh(userId, false);
    const onOnline = () => void refresh(userId, true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
      // Keadaan seperti "saldo belum diisi" bisa berubah di layar lain, jadi tidak boleh dipakai lagi saat kembali.
      if (view.gate) view = { ...view, gate: null, reading: true };
      if (!view.sheet) checkedAt = 0;
    };
  }, [userId]);

  return { ...current, reload: () => void refresh(userId, true) };
}

/** Tombol Keluar. Antreannya ikut dihapus, dan pengguna sudah diberi tahu lebih dulu. */
export async function forgetUser(userId: string): Promise<void> {
  generation++;
  reset(null);
  await Promise.all([deleteSnapshot(userId), deleteQueue(userId)]);
}

/** Dipanggil layar masuk. Tidak ada sesi, jadi data keuangan dibersihkan dan tab lain ikut keluar. Antrean menunggu pemiliknya. */
export async function forgetEveryone(): Promise<void> {
  generation++;
  reset(null);
  await clearSnapshots();
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("signed-out");
  channel.close();
}
