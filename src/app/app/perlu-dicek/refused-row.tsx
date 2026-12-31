"use client";

import { useRef } from "react";
import buttons from "@/components/button.module.css";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RowText } from "@/components/list-row";
import { formatRupiah } from "@/domain/money";
import { describeEntry, type QueuedEntry } from "@/domain/queue";
import { discardQueued, retryQueued } from "@/offline/use-ledger";
import styles from "./issues-screen.module.css";

/** Catatan di HP yang ditolak server, misalnya karena akunnya sudah diganti nama di Sheet. */
export function RefusedRow({ item }: { item: QueuedEntry }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { entry, problem } = item;
  const { name: event, place } = describeEntry(entry);
  const name = `${event} ${formatRupiah(entry.amount)}`;
  const day = entry.date.split("-").reverse().join("/");
  return (
    <li className={styles.refused}>
      <RowText title={name} detail={`${place}, ${day} ${entry.time.replace(":", ".")}`} problem={problem} />
      <div className={styles.actions}>
        <button className={buttons.refuse} type="button" onClick={() => dialog.current?.showModal()}>
          Hapus
        </button>
        <button className={buttons.soft} type="button" onClick={() => void retryQueued(item)}>
          Kirim lagi
        </button>
      </div>
      <ConfirmDialog ref={dialog} title={`Hapus ${name}?`} confirm="Hapus" onConfirm={() => void discardQueued(item)}>
        <p>Transaksi ini belum ada di Google Sheet, jadi tidak bisa dikembalikan setelah dihapus.</p>
      </ConfirmDialog>
    </li>
  );
}
