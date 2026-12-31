"use client";

import { useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { countQueued, forgetUser } from "@/offline/use-ledger";

/** Data keuangan di HP dihapus sebelum sesinya diakhiri. Catatan yang belum terkirim ikut hilang, jadi ditanyakan dulu. */
export function LogoutRow({ userId }: { userId: string }) {
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [queued, setQueued] = useState(0);

  async function leave() {
    await forgetUser(userId);
    form.current?.submit();
  }

  return (
    <>
      <form
        ref={form}
        action="/auth/logout"
        method="post"
        onSubmit={async (event) => {
          event.preventDefault();
          const count = await countQueued(userId);
          if (!count) return leave();
          setQueued(count);
          dialog.current?.showModal();
        }}
      >
        <button className={rowClass} type="submit">
          <RowText title="Keluar" />
          <Chevron />
        </button>
      </form>
      <ConfirmDialog ref={dialog} title="Keluar dari Sisain?" confirm="Keluar" onConfirm={leave}>
        <p>{queued} transaksi belum terkirim ke Google Sheet dan akan hilang. Buka Beranda saat online untuk mengirimnya dulu.</p>
      </ConfirmDialog>
    </>
  );
}
