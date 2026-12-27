import type { ReactNode } from "react";
import styles from "./notice.module.css";

export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <p className={styles.error} role="alert">
      {children}
    </p>
  );
}
