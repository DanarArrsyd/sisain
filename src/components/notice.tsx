import type { ReactNode } from "react";
import styles from "./notice.module.css";

/** Untuk hal yang perlu diperhatikan tetapi bukan kegagalan. */
export const warningClass = styles.warning;

export const infoClass = styles.info;

export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <p className={styles.error} role="alert">
      {children}
    </p>
  );
}
