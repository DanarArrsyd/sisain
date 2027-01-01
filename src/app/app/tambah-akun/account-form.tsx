"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import buttons from "@/components/button.module.css";
import { ChoiceChips } from "@/components/choice-chips";
import { HeroAmountInput, TextInput } from "@/components/field";
import { useKeyboardInset } from "@/components/keyboard";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { SwitchRow } from "@/components/switch-row";
import { accountTypeLabels } from "@/domain/account-label";
import { MAX_NAME, checkNewAccount, newAccountTypes, type NewAccount, type NewAccountField } from "@/domain/new-account";
import { addAccount, useLedger } from "@/offline/use-ledger";
import styles from "../entry-form.module.css";

const failures = {
  busy: "Sheet sedang dipakai proses lain. Tunggu sebentar, lalu simpan lagi.",
  conflict: "Nama ini sudah dipakai akun lain.",
  google: "Google Sheet tidak menjawab. Akun belum tentu tersimpan. Simpan lagi, isinya tidak akan dobel.",
  offline: "Butuh internet untuk menambah akun. Periksa internet, lalu simpan lagi.",
};

export function AccountForm({ userId }: { userId: string }) {
  const router = useRouter();
  const footer = useRef<HTMLDivElement>(null);
  useKeyboardInset(footer);
  // Dibaca di sini juga, karena form ini bisa dibuka langsung setelah saldo awal.
  useLedger(userId);
  const [balance, setBalance] = useState(0);
  const [type, setType] = useState<NewAccount["type"] | null>(null);
  const [name, setName] = useState("");
  const [counted, setCounted] = useState(true);
  const [saving, setSaving] = useState(false);
  const [invalid, setInvalid] = useState<{ field: NewAccountField; problem: string }>();
  const [failure, setFailure] = useState<keyof typeof failures>();
  const problem = (field: NewAccountField) => (invalid?.field === field ? invalid.problem : undefined);

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setInvalid(undefined);
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setFailure(undefined);
    // Nama yang sudah dipakai hanya diperiksa server, supaya kiriman ulang yang sudah tersimpan tidak ikut ditolak.
    const checked = checkNewAccount({ name, type, balance, counted }, []);
    setInvalid(checked.ok ? undefined : checked);
    if (!checked.ok) return;
    setSaving(true);
    const outcome = await addAccount(userId, checked.account);
    if (outcome === "saved") return router.replace("/app/saldo");
    if (outcome === "closed") return router.replace("/app");
    setSaving(false);
    if (typeof outcome === "object") setInvalid({ field: outcome.invalid, problem: outcome.problem });
    else setFailure(outcome);
  }

  const types = newAccountTypes.map((value) => ({ value, label: accountTypeLabels[value]! }));
  return (
    <form noValidate onSubmit={submit}>
      <PocketScreen
        top={
          <>
            <div className={styles.bar}>
              <h1 className={styles.title}>Tambah akun</h1>
              <Link className={styles.cancel} href="/app/saldo">
                Batal
              </Link>
            </div>
            <HeroAmountInput label="Saldo sekarang" value={balance} onChange={change(setBalance)} errorId={problem("balance") && "balance-problem"} />
          </>
        }
      >
        {problem("balance") && (
          <p id="balance-problem" className={styles.problem} role="alert">
            {problem("balance")}
          </p>
        )}
        <ChoiceChips
          label="Jenis"
          options={types.map(({ label }) => label)}
          value={types.find(({ value }) => value === type)?.label ?? null}
          onChange={change((label: string) => setType(types.find((option) => option.label === label)!.value))}
          error={problem("type")}
        />
        <div className={styles.field}>
          <TextInput label="Nama akun" placeholder="Contoh: GoPay" maxLength={MAX_NAME} value={name} onChange={change(setName)} error={problem("name")} />
        </div>
        <SwitchRow title="Ikut dihitung" detail="Masuk ke Aman dipakai hari ini" checked={counted} onChange={change(setCounted)} />
        <div className={styles.spacer} />
        <div ref={footer} className={styles.footer}>
          {failure && <ErrorNotice>{failures[failure]}</ErrorNotice>}
          <button className={buttons.success} type="submit" disabled={saving}>
            {saving ? "Menyimpan" : "Simpan akun"}
          </button>
        </div>
      </PocketScreen>
    </form>
  );
}
