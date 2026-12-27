"use client";

import { useId, useRef } from "react";
import buttons from "@/components/button.module.css";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { ErrorNotice } from "@/components/notice";
import { failureMessages, useAction } from "@/components/use-action";
import styles from "./disconnect-row.module.css";

export function DisconnectRow({ userId }: { userId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { run, pending, failure } = useAction(userId, "/api/google/disconnect");

  return (
    <>
      <button className={rowClass} type="button" onClick={() => dialog.current?.showModal()}>
        <RowText title="Putuskan Google Drive" detail="Sheet tetap ada di Drive" />
        <Chevron />
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}>
        <h2 id={titleId} className={styles.title}>
          Putuskan Google Drive?
        </h2>
        <p className={styles.body}>
          Izin Google dicabut, dan Sisain tidak bisa mencatat sampai dihubungkan lagi. Google Sheet tetap ada di Drive.
        </p>
        {failure && <ErrorNotice>{failureMessages[failure]}</ErrorNotice>}
        <div className={styles.actions}>
          <button className={buttons.neutral} type="button" onClick={() => dialog.current?.close()}>
            Batal
          </button>
          <button
            className={buttons.refuse}
            type="button"
            disabled={pending}
            onClick={async () => {
              if (await run()) dialog.current?.close();
            }}
          >
            Putuskan
          </button>
        </div>
      </dialog>
    </>
  );
}
