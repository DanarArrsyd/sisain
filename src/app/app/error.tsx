"use client";

import buttons from "@/components/button.module.css";
import { PocketScreen } from "@/components/pocket-screen";
import styles from "./error.module.css";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <PocketScreen top={<h1 className={styles.title}>Sisain</h1>}>
      <h2 className={styles.heading}>Halaman belum bisa dibuka</h2>
      <p className={styles.body}>Periksa internet, lalu coba lagi.</p>
      <div className={styles.spacer} />
      <button className={buttons.primary} type="button" onClick={reset}>
        Coba lagi
      </button>
    </PocketScreen>
  );
}
