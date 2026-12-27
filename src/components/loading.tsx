"use client";

import { useEffect, useState } from "react";
import { LoadingIcon } from "./loading-icon";
import styles from "./loading.module.css";

const SLOW_MS = 6_000;

/** Isi saku selama data belum ada. Kalau lama, teksnya mengatakan bahwa koneksinya yang lambat. */
export function Loading({ children }: { children: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={styles.loading} role="status">
      <LoadingIcon />
      <p>{slow ? "Koneksi lambat, masih memuat" : children}</p>
    </div>
  );
}
