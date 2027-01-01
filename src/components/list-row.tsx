import type { ReactNode } from "react";
import styles from "./list-row.module.css";

/** Isi satu baris daftar. Pembungkusnya (div, link, atau tombol) memakai rowClass. */
export function RowText({ title, detail, due, problem }: { title: string; detail?: string; /** Jatuh tempo yang belum lewat. */ due?: string; problem?: string }) {
  return (
    <span className={styles.text}>
      <span className={styles.title}>{title}</span>
      {detail && <span className={styles.detail}>{detail}</span>}
      {due && <span className={styles.due}>{due}</span>}
      {problem && <span className={styles.problem}>{problem}</span>}
    </span>
  );
}

export function Chevron() {
  return (
    <svg className={styles.chevron} width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 6l6 6-6 6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatusPill({ tone, children }: { tone: "success" | "neutral"; children: ReactNode }) {
  return <span className={`${styles.pill} ${styles[tone]}`}>{children}</span>;
}

export const rowClass = styles.row;
