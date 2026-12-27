"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { fillElapsed, fillLabel, startFilling, useFillHold } from "./fill-clock";
import { LoadingIcon } from "./loading-icon";
import styles from "./loading.module.css";

const SLOW_MS = 6_000;

/** Ikonnya baru terisi setelah JavaScript jalan, dan meneruskan isian dari layar memuat sebelumnya. */
function Filling({ text, leaving = false }: { text: string; leaving?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = root.current!;
    element.style.setProperty("--elapsed", `${-fillElapsed()}ms`);
    element.dataset.running = "";
  }, []);
  return (
    <div ref={root} className={leaving ? `${styles.loading} ${styles.leaving}` : styles.loading} role="status">
      <LoadingIcon />
      <p>{text}</p>
    </div>
  );
}

/** Isi saku selama data belum ada. Kalau lama, teksnya mengatakan bahwa koneksinya yang lambat. */
export function Loading({ children }: { children: string }) {
  const [slow, setSlow] = useState(false);
  return (
    <>
      <Waiting text={children} onSlow={setSlow} />
      <Filling text={slow ? "Koneksi lambat, masih memuat" : children} />
    </>
  );
}

/** Ditulis sebelum Filling, karena efeknya harus memulai hitungan sebelum ikon membacanya. */
function Waiting({ text, onSlow }: { text: string; onSlow: (slow: boolean) => void }) {
  useLayoutEffect(() => startFilling(text), [text]);
  useEffect(() => {
    const timer = setTimeout(() => onSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, [onSlow]);
  return null;
}

/** Sisa isian ikon saat datanya sudah siap. */
export const LoadingEnd = ({ leaving }: { leaving: boolean }) => <Filling text={fillLabel()} leaving={leaving} />;

/** Isi saku yang menunggu ikon penuh, lalu naik dari bawah. */
export function AfterLoading({ children }: { children: ReactNode }) {
  const phase = useFillHold();
  return phase === "idle" ? <div className={styles.enter}>{children}</div> : <LoadingEnd leaving={phase === "leaving"} />;
}
