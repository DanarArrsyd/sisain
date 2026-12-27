import type { ReactNode } from "react";
import styles from "./pocket-screen.module.css";

type Props = { top: ReactNode; children: ReactNode; variant?: "short" | "home" | "medium" | "tall" | "fill"; nav?: ReactNode };

/** Kerangka semua layar: bagian atas biru dan saku putih dengan satu garis jahitan. */
export function PocketScreen({ top, children, variant = "short", nav }: Props) {
  const screen = (
    <main className={nav ? styles.withNav : styles.screen}>
      <div className={`${styles.top} ${styles[variant]}`}>{top}</div>
      <div className={styles.pocket}>
        <svg className={styles.stitch} viewBox="0 0 350 6" aria-hidden="true">
          <path d="M3 3H347" strokeWidth="5" strokeLinecap="round" strokeDasharray="20 20.5" />
        </svg>
        {children}
      </div>
    </main>
  );
  if (!nav) return screen;
  return (
    <div className={styles.frame}>
      {screen}
      {nav}
    </div>
  );
}
