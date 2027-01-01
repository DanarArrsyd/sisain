"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import buttons from "@/components/button.module.css";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MoneyText } from "@/components/money-text";
import { ErrorNotice, infoClass, warningClass } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { parseBillLink } from "@/domain/bills";
import { formatDate } from "@/domain/date";
import { balanceEffects, canDelete, draftOf } from "@/domain/edit-entry";
import { everything, history, transactionTitle } from "@/domain/history";
import type { Ledger, Transaction } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { isSalary } from "@/domain/period";
import { deleteEntry, useSavedLedger, useSavedPending } from "@/offline/use-ledger";
import { SheetLink } from "../sheet-link";
import styles from "./detail-screen.module.css";
import { findEvent, openedTransaction, type Notice } from "./opened";

const failures = {
  busy: "Sheet sedang dipakai proses lain. Tunggu sebentar, lalu hapus lagi.",
  conflict: "Transaksi belum dihapus. Coba lagi.",
  google: "Google Sheet tidak menjawab. Transaksi belum tentu terhapus. Coba hapus lagi.",
  offline: "Tidak ada internet. Transaksi belum dihapus. Periksa internet, lalu coba lagi.",
};

export function DetailScreen() {
  const router = useRouter();
  const snapshot = useSavedLedger();
  const isOpen = snapshot !== null && openedTransaction(snapshot) !== null;
  // Setelah halaman dimuat ulang, tidak ada lagi transaksi yang dipilih.
  useEffect(() => {
    if (!isOpen) router.replace("/app/riwayat");
  }, [isOpen, router]);
  return isOpen ? <Detail snapshot={snapshot} /> : null;
}

function balanceAfter(ledger: Ledger, { id, date }: Transaction, account: string): number | null {
  const { days } = history(ledger, { ...everything, from: date, to: date, account });
  return days.flatMap(({ events }) => events).find(({ rows }) => rows.some((row) => row.id === id))?.balance ?? null;
}

function fieldsOf(ledger: Ledger, rows: readonly Transaction[]): [label: string, value: string][] {
  const main = rows[0]!;
  const { kind, category, method, from, to, date, time, note } = main;
  const accounts = [from, to].filter((name) => name !== null);
  const balances = accounts.flatMap((name): [string, string][] => {
    const balance = balanceAfter(ledger, main, name);
    return balance === null ? [] : [[accounts.length > 1 ? `Saldo ${name} setelahnya` : "Saldo setelahnya", formatRupiah(balance)]];
  });
  const fields: [string, string | null][] = [
    ["Kategori", category],
    ["Bayar pakai", method],
    ["Dari akun", from],
    [kind === "transfer" ? "Ke akun" : "Masuk ke", to],
    ...rows.slice(1).map((row): [string, string] => [transactionTitle(row), formatRupiah(row.amount)]),
    ["Mulai periode baru", isSalary(main) ? (main.startsPeriod ? "Ya" : "Tidak") : null],
    ["Tanggal", [formatDate(date), time?.replace(":", ".")].filter(Boolean).join(", ")],
    // Selain belanja, catatannya sudah menjadi judul.
    ["Catatan", note === transactionTitle(main) ? null : note],
  ];
  return [...fields.filter((field): field is [string, string] => field[1] !== null), ...balances];
}

function consequence(rows: readonly Transaction[]): string {
  const effects = [...balanceEffects(rows)].map(([name, amount]) => `${name} kembali ${amount > 0 ? "naik" : "turun"} ${formatRupiah(Math.abs(amount))}`);
  const balances = effects.length ? `Saldo ${effects.join(" dan ")}. ` : "";
  const unpaid = rows.some(({ link }) => parseBillLink(link)) ? "Tagihannya kembali belum dibayar. " : "";
  return `${balances}${unpaid}${rows.length > 1 ? `${rows.length} baris` : "Baris"} di Sheet ikut terhapus.`;
}

function NoticeText({ notice }: { notice: Notice }) {
  switch (notice) {
    case "saved":
      return <p className={infoClass} role="status">Perubahan tersimpan di Google Sheet.</p>;
    case "different":
      return <p className={warningClass} role="status">Transaksi ini sudah diubah di Sheet. Ini versi terbarunya.</p>;
    case "missing":
      return <p className={warningClass} role="status">Transaksi ini sudah dihapus di Sheet.</p>;
    case "broken":
      return <p className={warningClass} role="status">Baris transaksi ini perlu dicek di Sheet dan belum dihitung.</p>;
    case "misplaced":
      return <ErrorNotice>Sheet berubah tepat saat disimpan, jadi baris lain mungkin ikut berubah. Periksa Sheet, lalu pulihkan lewat riwayat versi kalau ada yang keliru.</ErrorNotice>;
  }
}

function Detail({ snapshot: latest }: { snapshot: LedgerSnapshot }) {
  const router = useRouter();
  const pending = useSavedPending();
  const dialog = useRef<HTMLDialogElement>(null);
  const [{ id, origin, notice: firstNotice }] = useState(() => openedTransaction(latest)!);
  const [notice, setNotice] = useState(firstNotice);
  const [failure, setFailure] = useState<string>();
  // Selama dihapus, isinya ditahan supaya tidak berganti menjadi "tidak ada" sebelum layarnya ditutup.
  const [held, setHeld] = useState<LedgerSnapshot | null>(null);
  const snapshot = held ?? latest;
  const { ledger, spreadsheetId } = snapshot;
  const rows = findEvent(snapshot, [id]);
  const back = <ScreenTitle back={origin}>Detail transaksi</ScreenTitle>;
  const openSheet = (
    <SheetLink spreadsheetId={spreadsheetId} className={buttons.primary}>
      Buka Google Sheet
    </SheetLink>
  );

  if (!rows) {
    return (
      <PocketScreen top={back}>
        <div className={styles.notice}>{notice && notice !== "saved" && notice !== "different" ? <NoticeText notice={notice} /> : <p className={warningClass}>Transaksi ini tidak ada lagi di catatan.</p>}</div>
        <div className={styles.spacer} />
        <div className={styles.single}>
          {notice === "misplaced" && openSheet}
          {notice === "broken" && (
            <Link className={buttons.primary} href="/app/perlu-dicek">
              Lihat yang perlu dicek
            </Link>
          )}
          <Link className={notice === "misplaced" || notice === "broken" ? buttons.neutral : buttons.primary} href={origin}>
            Kembali
          </Link>
        </div>
      </PocketScreen>
    );
  }

  const main = rows[0]!;
  const title = transactionTitle(main);
  const isPending = rows.some((row) => row.id !== null && pending.has(row.id));
  // Setelah baris lain mungkin ikut kena, isinya diperiksa di Sheet dulu sebelum diubah lagi dari app.
  const isUncertain = notice === "misplaced";
  const deletable = canDelete(rows) && !isUncertain;
  const editable = draftOf(rows, ledger.accounts) !== null && !isUncertain;

  async function remove() {
    dialog.current?.close();
    setFailure(undefined);
    setNotice(null);
    setHeld(latest);
    const outcome = await deleteEntry({ seen: rows! });
    if (outcome === "saved") return router.replace(origin);
    if (outcome === "closed") return router.replace("/app");
    setHeld(null);
    if (typeof outcome === "string") setFailure(failures[outcome]);
    else if ("mismatch" in outcome) setNotice(outcome.mismatch);
    else setFailure(outcome.problem);
  }

  return (
    <PocketScreen
      top={
        <>
          {back}
          <p className={styles.name}>{title}</p>
          <div className={styles.hero}>
            <p className={styles.amount} style={{ "--length": formatRupiah(main.amount).length + 1 } as CSSProperties}>
              <MoneyText amount={main.amount} kind={main.kind} />
            </p>
          </div>
        </>
      }
    >
      {notice && (
        <div className={styles.notice}>
          <NoticeText notice={notice} />
        </div>
      )}
      <dl className={styles.fields}>
        {fieldsOf(ledger, rows).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.spacer} />
      {failure && (
        <div className={styles.failure}>
          <ErrorNotice>{failure}</ErrorNotice>
        </div>
      )}
      {isPending ? (
        <p className={warningClass}>Belum terkirim. Bisa diubah atau dihapus setelah terkirim ke Google Sheet.</p>
      ) : (
        <div className={deletable ? styles.actions : styles.single}>
          {deletable && (
            <button className={buttons.refuse} type="button" disabled={held !== null} onClick={() => dialog.current?.showModal()}>
              {held ? "Menghapus" : "Hapus"}
            </button>
          )}
          {!editable && openSheet}
          {editable && held && (
            <button className={buttons.primary} type="button" disabled>
              Ubah transaksi
            </button>
          )}
          {editable && !held && (
            <Link className={buttons.primary} href="/app/transaksi/ubah">
              Ubah transaksi
            </Link>
          )}
        </div>
      )}
      <ConfirmDialog ref={dialog} title={`Hapus ${title} ${formatRupiah(main.amount)}?`} confirm="Hapus" permanent onConfirm={remove}>
        <p>{consequence(rows)}</p>
      </ConfirmDialog>
    </PocketScreen>
  );
}
