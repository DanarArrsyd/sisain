"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import buttons from "@/components/button.module.css";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DateInput, HeroAmountInput, SelectInput, TextInput } from "@/components/field";
import { useKeyboardInset } from "@/components/keyboard";
import { ErrorNotice, warningClass } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { SwitchRow } from "@/components/switch-row";
import { checkBillEdit, checkNewBill, firstDue, type BillField } from "@/domain/bills";
import { formatDate, todayIn } from "@/domain/date";
import { BILL_CATEGORY, billCategories } from "@/domain/entry-choices";
import type { Bill } from "@/domain/ledger";
import type { LedgerSnapshot, Mismatch } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { MAX_NAME } from "@/domain/new-account";
import { addBill, currentLedger, editBill, useSavedLedger } from "@/offline/use-ledger";
import styles from "../entry-form.module.css";
import { openedBill } from "./opened";

const BACK = "/app/tagihan";
const failures = {
  busy: "Sheet sedang dipakai proses lain. Tunggu sebentar, lalu simpan lagi.",
  conflict: "Tagihan ini sudah tersimpan dengan isi sebelumnya. Periksa di Tagihan.",
  google: "Google Sheet tidak menjawab. Tagihan belum tentu tersimpan. Simpan lagi, isinya tidak akan dobel.",
  offline: "Tidak ada internet. Tagihan belum tersimpan. Periksa internet, lalu simpan lagi.",
};
const mismatches: Record<Exclude<Mismatch, "different">, string> = {
  missing: "Tagihan ini sudah dihapus di Sheet.",
  broken: "Baris tagihan ini perlu dicek di Sheet dan belum dihitung.",
  misplaced: "Sheet berubah tepat saat disimpan, jadi baris lain mungkin ikut berubah. Periksa Sheet, lalu pulihkan lewat riwayat versi kalau ada yang keliru.",
};

/** Form memakai data yang sudah ada di HP. Tanpa data itu, layar Tagihan yang membacanya. */
export function NewBillScreen() {
  const router = useRouter();
  const snapshot = useSavedLedger();
  useEffect(() => {
    if (!snapshot) router.replace(BACK);
  }, [snapshot, router]);
  return snapshot && <BillForm snapshot={snapshot} />;
}

export function EditBillScreen() {
  const router = useRouter();
  const snapshot = useSavedLedger();
  // Diambil sekali, supaya data terbaru yang datang di belakang tidak dianggap sudah dilihat pengguna.
  const [original] = useState(() => (snapshot ? openedBill(snapshot) : undefined));
  const isReady = snapshot !== null && original !== undefined;
  useEffect(() => {
    if (!isReady) router.replace(BACK);
  }, [isReady, router]);
  return isReady ? <BillForm snapshot={snapshot} original={original} /> : null;
}

const describe = ({ name, amount, category, recurring, day, dueDate }: Bill) =>
  `${name}, ${formatRupiah(amount)}, ${category}, ${recurring ? `setiap tanggal ${day}` : formatDate(dueDate)}`;

function BillForm({ snapshot, original }: { snapshot: LedgerSnapshot; original?: Bill }) {
  const router = useRouter();
  const footer = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useKeyboardInset(footer);
  const { ledger, timeZone } = snapshot;
  // Dibuat sekali, supaya simpan yang diulang tidak menjadi tagihan dobel.
  const [id] = useState(() => crypto.randomUUID());
  const [seen, setSeen] = useState(original);
  const [amount, setAmount] = useState(original?.amount ?? 0);
  const [name, setName] = useState(original?.name ?? "");
  const [category, setCategory] = useState(original?.category ?? BILL_CATEGORY);
  const [recurring, setRecurring] = useState(original?.recurring ?? true);
  const [day, setDay] = useState(original ? String(original.day) : "");
  const [dueDate, setDueDate] = useState(original?.dueDate ?? "");
  const [saving, setSaving] = useState<"save" | "stop">();
  const [invalid, setInvalid] = useState<{ field: BillField; problem: string }>();
  const [failure, setFailure] = useState<string>();
  const [changed, setChanged] = useState<Bill>();
  const problem = (field: BillField) => (invalid?.field === field ? invalid.problem : undefined);

  const today = todayIn(timeZone, new Date());
  const dayNumber = /^\d{1,2}$/.test(day.trim()) ? Number(day) : null;
  const isDay = dayNumber !== null && dayNumber >= 1 && dayNumber <= 31;
  const categories = [...new Set([category, ...billCategories(ledger)])].sort((a, b) => Number(b === BILL_CATEGORY) - Number(a === BILL_CATEGORY));

  const change = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setInvalid(undefined);
  };

  function showProblem(found: typeof invalid) {
    setInvalid(found);
    if (found) requestAnimationFrame(() => document.querySelector('form [role="alert"], form [aria-invalid="true"]')?.scrollIntoView({ block: "center" }));
  }

  async function submit(active: boolean) {
    if (saving) return;
    setFailure(undefined);
    const fields = { name, amount, category, day: recurring ? dayNumber : null, dueDate: recurring ? null : dueDate };
    const context = { today, categories: ledger.categories };
    const draft = { ...fields, active };
    const bill = { ...fields, id, recurring };
    const checked = seen ? checkBillEdit(seen, draft, context) : checkNewBill(bill, context);
    showProblem(checked.ok ? undefined : checked);
    if (!checked.ok) return;

    setSaving(active ? "save" : "stop");
    const outcome = await (seen ? editBill({ seen, draft }) : addBill(bill));
    if (outcome === "saved") return router.replace(BACK);
    if (outcome === "closed") return router.replace("/app");
    setSaving(undefined);
    if (typeof outcome === "string") return setFailure(failures[outcome]);
    if ("invalid" in outcome) return showProblem({ field: outcome.invalid, problem: outcome.problem });
    if (outcome.mismatch !== "different") return setFailure(mismatches[outcome.mismatch]);
    const latest = currentLedger()?.ledger.bills.find((item) => item.id === seen!.id);
    if (!latest) return setFailure(mismatches.missing);
    setSeen(latest);
    setChanged(latest);
  }

  return (
    <>
      <form
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void submit(seen?.active ?? true);
        }}
      >
        <PocketScreen
          top={
            <>
              <div className={styles.bar}>
                <h1 className={styles.title}>{original ? "Ubah tagihan" : "Tambah tagihan"}</h1>
                <Link className={styles.cancel} href={BACK}>
                  Batal
                </Link>
              </div>
              <HeroAmountInput value={amount} onChange={change(setAmount)} errorId={problem("amount") && "amount-problem"} />
            </>
          }
        >
          {problem("amount") && (
            <p id="amount-problem" className={styles.problem} role="alert">
              {problem("amount")}
            </p>
          )}
          <div className={styles.field}>
            <TextInput label="Nama" placeholder="Contoh: Internet" maxLength={MAX_NAME} value={name} onChange={change(setName)} error={problem("name")} />
          </div>
          <div className={styles.field}>
            <SelectInput label="Kategori" options={categories} value={category} onChange={change(setCategory)} error={problem("category")} />
          </div>
          <div className={styles.field}>
            {recurring ? (
              <TextInput
                label="Jatuh tempo setiap tanggal"
                placeholder="1 sampai 31"
                numeric
                maxLength={2}
                value={day}
                onChange={change(setDay)}
                hint={isDay && !original ? `Pertama jatuh tempo ${formatDate(firstDue(dayNumber, today))}.` : undefined}
                error={problem("day")}
              />
            ) : (
              <DateInput label="Jatuh tempo" min={original ? undefined : today} value={dueDate} onChange={change(setDueDate)} error={problem("dueDate")} />
            )}
          </div>
          {!original && <SwitchRow title="Berulang" detail="Muncul lagi setiap bulan" checked={recurring} onChange={change(setRecurring)} />}
          <div className={styles.spacer} />
          {original && (
            <button className={buttons.refuse} type="button" disabled={saving !== undefined} onClick={() => dialog.current?.showModal()}>
              {saving === "stop" ? "Menghentikan" : "Hentikan tagihan"}
            </button>
          )}
          <div ref={footer} className={styles.footer}>
            {changed && (
              <p className={warningClass} role="status">
                Tagihan ini baru diubah di Sheet menjadi {describe(changed)}. Ulangi kalau isian ini yang benar.
              </p>
            )}
            {failure && <ErrorNotice>{failure}</ErrorNotice>}
            {problem("bill") && <ErrorNotice>{problem("bill")!}</ErrorNotice>}
            <button className={buttons.success} type="submit" disabled={saving !== undefined}>
              {saving === "save" ? "Menyimpan" : original ? "Simpan perubahan" : "Simpan tagihan"}
            </button>
          </div>
        </PocketScreen>
      </form>
      {original && (
        <ConfirmDialog
          ref={dialog}
          title={`Hentikan ${original.name}?`}
          confirm="Hentikan"
          onConfirm={() => {
            dialog.current?.close();
            void submit(false);
          }}
        >
          <p>Yang belum dibayar tidak ditagih lagi. Pembayaran yang sudah tercatat tetap ada.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
