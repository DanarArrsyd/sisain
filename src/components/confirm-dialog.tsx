"use client";

import { useId, type ReactNode, type RefObject } from "react";
import buttons from "./button.module.css";
import styles from "./confirm-dialog.module.css";

type Props = { ref: RefObject<HTMLDialogElement | null>; title: string; children: ReactNode; confirm: string; pending?: boolean; onConfirm: () => void };

/** Untuk tindakan yang tidak bisa dibatalkan. Batal memakai varian netral, supaya tidak tertukar. */
export function ConfirmDialog({ ref, title, children, confirm, pending, onConfirm }: Props) {
  const titleId = useId();
  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <div className={styles.body}>{children}</div>
      <div className={styles.actions}>
        <button className={buttons.neutral} type="button" onClick={() => ref.current?.close()}>
          Batal
        </button>
        <button className={buttons.refuse} type="button" disabled={pending} onClick={onConfirm}>
          {confirm}
        </button>
      </div>
    </dialog>
  );
}
