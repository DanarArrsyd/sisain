"use client";

import { useId, type ReactNode, type RefObject } from "react";
import styles from "./bottom-sheet.module.css";

type Props = {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  /** Tombol di kanan judul. */
  action?: ReactNode;
  children: ReactNode;
  onClose?: () => void;
  /** Menyentuh area gelap ikut menutup, untuk lembar yang aman dibatalkan. */
  dismissible?: boolean;
};

/** Lembar dari bawah layar. Escape selalu menutupnya. */
export function BottomSheet({ ref, title, action, children, onClose, dismissible = false }: Props) {
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      // Isinya memenuhi dialog, jadi sentuhan yang mengenai dialog sendiri berasal dari area gelap.
      onClick={dismissible ? (event) => event.target === event.currentTarget && event.currentTarget.close() : undefined}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {action}
        </div>
        {children}
      </div>
    </dialog>
  );
}
