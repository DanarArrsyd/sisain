import Link from "next/link";
import styles from "./screen-title.module.css";

/** Judul bagian atas pendek. Layar detail memakai panah kembali di kiri. */
export function ScreenTitle({ children, back }: { children: string; back?: string }) {
  return (
    <div className={styles.bar}>
      {back && (
        <Link className={styles.back} href={back} aria-label="Kembali">
          <svg width="24" height="24" viewBox="0 0 24 24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </Link>
      )}
      <h1 className={styles.title}>{children}</h1>
    </div>
  );
}
