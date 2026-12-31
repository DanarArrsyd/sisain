"use client";

import { liquidAccounts } from "@/domain/entry-choices";
import { formatRupiah } from "@/domain/money";
import { EntryScreen, smallPresets } from "../entry-form";
import { TransferForm } from "../transfer-form";

export function TransferScreen() {
  return (
    <EntryScreen>
      {(snapshot, restart) => {
        const accounts = liquidAccounts(snapshot.ledger.accounts);
        return (
          <TransferForm
            kind="transfer"
            snapshot={snapshot}
            onRestart={restart}
            title="Pindah antar akun"
            submit="Simpan pindahan"
            back="/app/saldo"
            presets={smallPresets}
            sources={accounts}
            targets={accounts}
            feeHint="Dicatat sebagai pengeluaran."
            info="Dipakai untuk isi saldo e-wallet atau memindahkan uang sendiri."
            describe={({ amount, from, to }) => `Pindah ${formatRupiah(amount)} dari ${from} ke ${to}`}
          />
        );
      }}
    </EntryScreen>
  );
}
