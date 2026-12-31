"use client";

import { useEffect, useRef } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import buttons from "@/components/button.module.css";
import { RowText, rowClass } from "@/components/list-row";
import { MoneyText } from "@/components/money-text";
import { differences, type Difference } from "@/domain/edit-entry";
import styles from "./conflict-sheet.module.css";
import type { Conflict } from "./use-edit";

type Props = { conflict: Conflict; onClose: () => void; onSheet: () => void; onMine: () => void };

/** Menutup lembar ini tidak memilih apa pun, dan isian di form tetap ada. */
export function ConflictSheet({ conflict: { sheet, mine }, onClose, onSheet, onMine }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  const others = differences(sheet.draft, mine);
  const detail = (side: "sheet" | "mine") => others.map((other: Difference) => `${other.label} ${other[side]}`).join(", ") || undefined;
  return (
    <BottomSheet ref={dialog} title="Transaksi ini sudah diubah di Sheet" onClose={onClose}>
      <p className={styles.text}>Pilih versi yang mau dipakai.</p>
      <ul className={styles.versions}>
        <li className={rowClass}>
          <RowText title="Di Sheet" detail={detail("sheet")} />
          <MoneyText amount={sheet.draft.amount} />
        </li>
        <li className={rowClass}>
          <RowText title="Perubahan ini" detail={detail("mine")} />
          <MoneyText amount={mine.amount} />
        </li>
      </ul>
      <div className={styles.actions}>
        <button className={buttons.neutral} type="button" onClick={onSheet}>
          Pakai dari Sheet
        </button>
        <button className={buttons.success} type="button" onClick={onMine}>
          Pakai yang ini
        </button>
      </div>
    </BottomSheet>
  );
}
