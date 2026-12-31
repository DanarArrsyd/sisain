"use client";

import type { ReactNode, RefObject } from "react";
import { BottomSheet } from "./bottom-sheet";
import buttons from "./button.module.css";
import styles from "./confirm-dialog.module.css";

type Props = { ref: RefObject<HTMLDialogElement | null>; title: string; children: ReactNode; confirm: string; /** Datanya hilang permanen di Google Sheet. */ permanent?: boolean; pending?: boolean; onConfirm: () => void };

/** Untuk tindakan yang tidak bisa dibatalkan. Batal memakai varian netral, supaya tidak tertukar. */
export function ConfirmDialog({ ref, title, children, confirm, permanent = false, pending, onConfirm }: Props) {
  return (
    <BottomSheet ref={ref} title={title}>
      <div className={styles.body}>{children}</div>
      <div className={styles.actions}>
        <button className={buttons.neutral} type="button" onClick={() => ref.current?.close()}>
          Batal
        </button>
        <button className={permanent ? buttons.danger : buttons.refuse} type="button" disabled={pending} onClick={onConfirm}>
          {confirm}
        </button>
      </div>
    </BottomSheet>
  );
}
