"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import buttons from "@/components/button.module.css";
import { AmountInput, DateInput } from "@/components/field";
import { ErrorNotice } from "@/components/notice";
import { postAs } from "@/components/post-as";
import type { InitialBalance, InitialBalanceField } from "@/domain/initial-balance";
import styles from "./balance-form.module.css";

const fieldErrors: Record<InitialBalanceField, string> = {
  bank: "Isi saldo M-Banking dengan angka bulat.",
  cash: "Isi cash dengan angka bulat.",
  nextPayday: "Pilih hari ini atau tanggal sesudahnya.",
};
const messages = {
  busy: "Sheet sedang dipakai proses lain. Tunggu sebentar, lalu simpan lagi.",
  conflict: "Saldo awal sudah ada di Sheet dengan isi yang berbeda. Ubah langsung di tab Akun.",
  google: "Google Sheet tidak menjawab. Saldo belum tentu tersimpan. Simpan lagi, isinya tidak akan dobel.",
  offline: "Tidak ada internet. Saldo belum tersimpan. Periksa internet, lalu simpan lagi.",
};
type Failure = keyof typeof messages;
type Reply = { saved?: true; invalid?: InitialBalanceField; error?: Failure | "not-ready" | "disconnected" };

export function BalanceForm({ userId, today }: { userId: string; today: string }) {
  const router = useRouter();
  const [balance, setBalance] = useState<InitialBalance>({ bank: 0, cash: 0, nextPayday: null });
  const [saving, setSaving] = useState(false);
  const [invalid, setInvalid] = useState<InitialBalanceField>();
  const [failure, setFailure] = useState<Failure>();

  const change = (values: Partial<InitialBalance>) => {
    setBalance({ ...balance, ...values });
    setInvalid(undefined);
  };

  async function save(next: string) {
    setSaving(true);
    setInvalid(undefined);
    setFailure(undefined);
    try {
      const reply = await postAs<Reply>(userId, "/api/sheet/initial-balance", balance);
      if (!reply) return;
      if (reply.saved) return router.replace(next);
      if (reply.error === "not-ready" || reply.error === "disconnected") return router.replace("/app");
      setInvalid(reply.invalid);
      setFailure(reply.error);
    } catch {
      setFailure(navigator.onLine ? "google" : "offline");
    }
    setSaving(false);
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void save("/app");
      }}
    >
      <p className={styles.intro}>Isi sesuai uang yang ada sekarang. Bisa diubah nanti.</p>
      <AmountInput label="M-Banking" value={balance.bank} onChange={(bank) => change({ bank })} error={invalid === "bank" ? fieldErrors.bank : undefined} />
      <AmountInput label="Cash di tangan" value={balance.cash} onChange={(cash) => change({ cash })} error={invalid === "cash" ? fieldErrors.cash : undefined} />
      {/* Saldo di atas disimpan dulu, karena akun lain baru bisa ditambahkan setelah dua akun pertama ada. */}
      <button className={buttons.soft} type="button" disabled={saving} onClick={() => void save("/app/tambah-akun")}>
        Tambah akun lain
      </button>
      <div className={styles.payday}>
        <DateInput
          label="Perkiraan gajian berikutnya"
          hint="Dipakai untuk menghitung jatah harian."
          value={balance.nextPayday ?? ""}
          min={today}
          onChange={(date) => change({ nextPayday: date || null })}
          error={invalid === "nextPayday" ? fieldErrors.nextPayday : undefined}
        />
      </div>
      <div className={styles.spacer} />
      {failure && <ErrorNotice>{messages[failure]}</ErrorNotice>}
      <button className={buttons.success} type="submit" disabled={saving}>
        {saving ? "Menyimpan" : "Simpan dan mulai"}
      </button>
    </form>
  );
}
