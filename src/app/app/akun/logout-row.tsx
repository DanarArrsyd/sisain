"use client";

import { Chevron, RowText, rowClass } from "@/components/list-row";
import { forgetUser } from "@/offline/use-ledger";

/** Data keuangan di HP dihapus sebelum sesinya diakhiri. */
export function LogoutRow({ userId }: { userId: string }) {
  return (
    <form
      action="/auth/logout"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        await forgetUser(userId);
        form.submit();
      }}
    >
      <button className={rowClass} type="submit">
        <RowText title="Keluar" />
        <Chevron />
      </button>
    </form>
  );
}
