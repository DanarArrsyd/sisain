import { useState, useSyncExternalStore } from "react";

/** Satu putaran ikon. Persentase di loading-icon.module.css mengikuti angka ini. */
const FILLED_MS = 600;
const FADING_MS = 1_500;
const CYCLE_MS = 1_650;
/** Ikon yang penuh dibiarkan terlihat sebentar sebelum memudar. */
const REST_MS = 80;
const LEAVE_MS = 160;

export type FillPhase = "idle" | "filling" | "leaving";

let phase: FillPhase = "idle";
let startedAt = 0;
let label = "Memuat";
let waiting = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function setPhase(next: FillPhase) {
  phase = next;
  listeners.forEach((listener) => listener());
}

const untilFull = (elapsed: number) => {
  const position = elapsed % CYCLE_MS;
  return position >= FILLED_MS && position < FADING_MS ? 0 : ((FILLED_MS - position + CYCLE_MS) % CYCLE_MS) + REST_MS;
};

function finish() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setPhase("idle");
  timer = setTimeout(() => {
    setPhase("leaving");
    timer = setTimeout(() => setPhase("idle"), LEAVE_MS);
  }, untilFull(performance.now() - startedAt));
}

/** Dipanggil selama data belum ada. Setelah pemanggil terakhir selesai, ikonnya diteruskan sampai penuh. */
export function startFilling(text: string): () => void {
  clearTimeout(timer);
  waiting++;
  label = text;
  if (phase !== "filling") {
    startedAt = performance.now();
    setPhase("filling");
  }
  return () => {
    if (--waiting === 0) finish();
  };
}

export const fillElapsed = () => performance.now() - startedAt;
export const fillLabel = () => label;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/**
 * Dipakai layar yang isinya sudah siap. Selama belum "idle", layar itu masih menampilkan ikon.
 * Hanya berlaku sekali sejak layar muncul, supaya pemuatan berikutnya tidak menyembunyikan isinya.
 */
export function useFillHold(): FillPhase {
  const current = useSyncExternalStore(subscribe, () => phase, () => "idle" as const);
  const [released, setReleased] = useState(false);
  if (!released && current === "idle") setReleased(true);
  return released ? "idle" : current;
}
