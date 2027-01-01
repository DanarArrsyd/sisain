"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import buttons from "@/components/button.module.css";
import { useFillHold } from "@/components/fill-clock";
import { openNumberKeyboard } from "@/components/keyboard";
import { RowText, StatusPill } from "@/components/list-row";
import { AfterLoading, Loading, LoadingEnd } from "@/components/loading";
import { LoadingIcon } from "@/components/loading-icon";
import { MoneyText } from "@/components/money-text";
import { ErrorNotice, infoClass, warningClass } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { TalkingSiSisa } from "@/components/talking-si-sisa";
import { billsNow, dueLabel, type Due } from "@/domain/bills";
import { formatReadTime, todayIn } from "@/domain/date";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { safeToSpend } from "@/domain/safe-to-spend";
import { useLedger } from "@/offline/use-ledger";
import { BillsPlaceholder } from "./bills-placeholder";
import styles from "./bills-screen.module.css";
import { openBill } from "./opened";
import { PaySheet } from "./pay-sheet";

export function BillsScreen({ userId }: { userId: string }) {
  const router = useRouter();
  const ledger = useLedger(userId);
  const { snapshot, gate, failed, reload } = ledger;

  // Keadaan seperti Sheet di Sampah ditangani Beranda.
  useEffect(() => {
    if (gate) router.replace("/app");
  }, [gate, router]);

  if (snapshot) return <Bills {...ledger} snapshot={snapshot} />;
  return (
    <PocketScreen top={<BillsPlaceholder />} nav={<BottomNav />}>
      {failed ? (
        <AfterLoading>
          <div className={styles.notice}>
            <ErrorNotice>Google Sheet tidak bisa dibaca. Periksa internet, lalu coba lagi.</ErrorNotice>
          </div>
          <button className={`${buttons.soft} ${styles.retry}`} type="button" onClick={reload}>
            Coba lagi
          </button>
        </AfterLoading>
      ) : (
        <Loading>Membaca Google Sheet</Loading>
      )}
    </PocketScreen>
  );
}

const amountSize = (text: string) => (text.length <= 12 ? styles.amount : text.length <= 14 ? styles.amountLong : styles.amountLongest);

type Props = Omit<ReturnType<typeof useLedger>, "snapshot"> & { snapshot: LedgerSnapshot };

function Bills({ snapshot, reading, failed, reload }: Props) {
  const phase = useFillHold();
  const [paying, setPaying] = useState<Due | null>(null);
  const [paid, setPaid] = useState<string>();

  if (phase !== "idle") {
    return (
      <PocketScreen top={<BillsPlaceholder />} nav={<BottomNav />}>
        <LoadingEnd leaving={phase === "leaving"} />
      </PocketScreen>
    );
  }

  const { ledger, readAt, timeZone } = snapshot;
  const now = new Date();
  const today = todayIn(timeZone, now);
  const { overdue, upcoming, total, settled, later } = billsNow(ledger, today);
  const count = overdue.length + upcoming.length;
  const isEmpty = count + settled.length + later.length === 0;
  const amount = formatRupiah(total);
  const safety = safeToSpend(ledger, today);
  const isCovered = !reading && failed !== "google" && total > 0 && !overdue.length && safety !== null && safety.free >= 0;

  const add = (
    <Link className={styles.add} href="/app/tagihan/tambah" onClick={openNumberKeyboard}>
      Tambah
    </Link>
  );
  const rows = (dues: readonly Due[]) => (
    <ul className={styles.list}>
      {dues.map((due) => {
        const { bill, month, date } = due;
        const label = dueLabel(date, today);
        return (
          <li key={`${bill.id}-${month}`} className={styles.row}>
            <Link className={styles.open} href="/app/tagihan/ubah" onClick={() => openBill(snapshot, bill.id)}>
              <RowText title={bill.name} {...(date < today ? { problem: label } : { due: label })} />
              <MoneyText amount={bill.amount} />
            </Link>
            <button
              className={styles.pay}
              type="button"
              aria-label={`Bayar ${bill.name}, ${label}`}
              onClick={() => {
                setPaid(undefined);
                setPaying(due);
              }}
            >
              Bayar
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <PocketScreen
        variant={isCovered ? "home" : "short"}
        nav={<BottomNav />}
        top={
          <>
            <ScreenTitle>Tagihan</ScreenTitle>
            <p className={styles.label}>{ledger.nextPayday === null ? "Belum dibayar bulan ini" : "Belum dibayar sebelum gajian"}</p>
            <p className={amountSize(amount)}>{amount}</p>
            <p className={styles.caption} aria-live="polite">
              {reading && <LoadingIcon variant="onPrimary" />}
              {reading ? "Memuat yang terbaru" : count > 0 && `${count} tagihan${overdue.length ? `, ${overdue.length} sudah lewat` : ""}`}
            </p>
            {isCovered && <TalkingSiSisa texts={["Uangnya udah disisain. Tinggal bayar."]} />}
          </>
        }
      >
        <AfterLoading>
          {failed && (
            <div className={styles.notice}>
              {failed === "offline" ? (
                <p className={warningClass} role="status">
                  Sedang offline. Yang tampil adalah data terakhir pukul {formatReadTime(readAt, timeZone, now)}.
                </p>
              ) : (
                <>
                  <ErrorNotice>Google Sheet tidak bisa dibaca. Yang tampil adalah data terakhir pukul {formatReadTime(readAt, timeZone, now)}.</ErrorNotice>
                  <button className={`${buttons.soft} ${styles.retry}`} type="button" onClick={reload}>
                    Coba lagi
                  </button>
                </>
              )}
            </div>
          )}
          {paid && (
            <p className={`${infoClass} ${styles.notice}`} role="status">
              Pembayaran {paid} tercatat.
            </p>
          )}
          {isEmpty ? (
            <>
              <h2 className={`${styles.heading} ${styles.first}`}>Belum ada tagihan</h2>
              <p className={styles.empty}>Tambahkan yang rutin dibayar, misalnya kos, listrik, atau internet. Nanti otomatis dipotong dari jatah harian.</p>
              <Link className={buttons.primary} href="/app/tagihan/tambah" onClick={openNumberKeyboard}>
                Tambah tagihan
              </Link>
            </>
          ) : (
            <>
              {overdue.length > 0 && <Section title="Sudah lewat">{rows(overdue)}</Section>}
              <Section title="Perlu dibayar" action={add}>
                {upcoming.length > 0 ? rows(upcoming) : <p className={styles.none}>{ledger.nextPayday === null ? "Tidak ada lagi bulan ini." : "Tidak ada lagi sebelum gajian."}</p>}
              </Section>
              {settled.length > 0 && (
                <Section title="Beres">
                  <ul className={styles.list}>
                    {settled.map(({ bill, amount: paidAmount, id }, index) => {
                      const content = (
                        <>
                          <RowText title={bill.name} />
                          <MoneyText amount={paidAmount} />
                          <StatusPill tone="success">Lunas</StatusPill>
                        </>
                      );
                      return (
                        <li key={id ?? index} className={styles.settled}>
                          {bill.active ? (
                            <Link className={styles.open} href="/app/tagihan/ubah" onClick={() => openBill(snapshot, bill.id)}>
                              {content}
                            </Link>
                          ) : (
                            <div className={styles.open}>{content}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </Section>
              )}
              {later.length > 0 && <Section title={ledger.nextPayday === null ? "Bulan berikutnya" : "Setelah gajian"}>{rows(later)}</Section>}
            </>
          )}
        </AfterLoading>
      </PocketScreen>
      {paying && <PaySheet snapshot={snapshot} due={paying} onPaid={() => setPaid(paying.bill.name)} onClose={() => setPaying(null)} />}
    </>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className={styles.header}>
        <h2 className={styles.heading}>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
