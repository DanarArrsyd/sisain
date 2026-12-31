"use client";

import { useRef } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { ErrorNotice } from "@/components/notice";
import { failureMessages, useAction } from "@/components/use-action";

export function DisconnectRow({ userId }: { userId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { run, pending, failure } = useAction(userId, "/api/google/disconnect");

  return (
    <>
      <button className={rowClass} type="button" onClick={() => dialog.current?.showModal()}>
        <RowText title="Putuskan Google Drive" detail="Sheet tetap ada di Drive" />
        <Chevron />
      </button>
      <ConfirmDialog
        ref={dialog}
        title="Putuskan Google Drive?"
        confirm="Putuskan"
        pending={pending}
        onConfirm={async () => {
          if (await run()) dialog.current?.close();
        }}
      >
        <p>Izin Google dicabut, dan Sisain tidak bisa mencatat sampai dihubungkan lagi. Google Sheet tetap ada di Drive.</p>
        {failure && <ErrorNotice>{failureMessages[failure]}</ErrorNotice>}
      </ConfirmDialog>
    </>
  );
}
