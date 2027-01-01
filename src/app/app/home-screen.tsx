"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BottomNav } from "@/components/bottom-nav";
import buttons from "@/components/button.module.css";
import { RowText, rowClass } from "@/components/list-row";
import { useFillHold } from "@/components/fill-clock";
import { AfterLoading, Loading, LoadingEnd } from "@/components/loading";
import { LoadingIcon } from "@/components/loading-icon";
import { openNumberKeyboard } from "@/components/keyboard";
import { MoneyText } from "@/components/money-text";
import { ErrorNotice, infoClass, warningClass } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { TalkingSiSisa } from "@/components/talking-si-sisa";
import { TransactionRow } from "@/components/transaction-row";
import { accountLabel, listAccounts } from "@/domain/account-label";
import { billsNow } from "@/domain/bills";
import { canWithdraw } from "@/domain/entry-choices";
import { daysBetween, formatReadTime, formatShortDate, todayIn } from "@/domain/date";
import { groupEvents } from "@/domain/history";
import { availableMoney, balances, isLiquid } from "@/domain/ledger";
import type { LedgerSnapshot } from "@/domain/ledger-reply";
import { formatRupiah } from "@/domain/money";
import { isUnsent } from "@/domain/queue";
import { safeToSpend, speeches, type Safety } from "@/domain/safe-to-spend";
import { registerOffline } from "@/offline/register";
import { useLedger } from "@/offline/use-ledger";
import styles from "./home-screen.module.css";
import { MissingScreen, TrashedScreen } from "./recovery-screen";
import { startHistory } from "./riwayat/history-filter";
import { SheetLink } from "./sheet-link";
import { startIncome } from "./uang-masuk/start";
import { ReturnScroll, openTransaction } from "./transaksi/opened";

/** Angka utama Beranda. Yang kurang atau lewat tampil merah di kotak putih. */
type Hero = { label: string; amount: number; isBad: boolean; caption: string };

function countdown({ daysLeft }: Safety): string {
  if (daysLeft < 0) return "Perkiraan gajian sudah lewat";
  return daysLeft === 0 ? "Perkiraan gajian hari ini" : `${daysLeft} hari lagi ke gajian`;
}

function heroOf(safety: Safety | null, total: number, names: readonly string[]): Hero {
  if (!safety) return { label: "Uang yang ada", amount: total, isBad: total < 0, caption: listAccounts(names) };
  const caption = countdown(safety);
  if (safety.free < 0) return { label: "Kurang sampai gajian", amount: -safety.free, isBad: true, caption };
  if (safety.safe < 0) return { label: "Lewat dari jatah hari ini", amount: -safety.safe, isBad: true, caption };
  return { label: "Aman dipakai hari ini", amount: safety.safe, isBad: false, caption };
}

const amountSize = (text: string) => (text.length <= 12 ? styles.hero : text.length <= 14 ? styles.heroLong : styles.heroLongest);

type HomeProps = { userId: string; timeZone: string; fileName: string; /** Dibuka dari halaman offline, jadi server belum ikut menentukan layarnya. */ offlinePage?: boolean };

export function HomeScreen({ userId, timeZone, fileName, offlinePage = false }: HomeProps) {
  const router = useRouter();
  const ledger = useLedger(userId);
  const { snapshot, gate, reading, failed, reload } = ledger;
  const gateState = gate?.state;
  const savedZone = snapshot?.timeZone;

  useEffect(() => {
    if (gateState && offlinePage) window.location.replace("/app");
    else if (gateState === "empty") router.replace("/app/sheet-selesai");
    else if (gateState === "disconnected" || gateState === "signed-out" || gateState === "not-ready") router.refresh();
  }, [gateState, offlinePage, router]);

  useEffect(registerOffline, []);

  // Zona waktu bisa baru saja diganti di Akun Google, sedangkan form memakai yang tersimpan.
  useEffect(() => {
    if (savedZone && savedZone !== timeZone) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedZone, timeZone]);

  if (gate?.state === "trashed") return <TrashedScreen userId={userId} fileName={gate.fileName ?? fileName} onDone={reload} />;
  if (gate?.state === "missing") return <MissingScreen userId={userId} fileName={gate.fileName ?? fileName} onDone={reload} />;

  const nav = <BottomNav />;
  const wordmark = <p className={styles.wordmark}>sisain</p>;

  if (gate?.state === "broken") {
    return (
      <PocketScreen top={wordmark} nav={nav}>
        <div className={styles.first}>
          <ErrorNotice>
            Sheet belum bisa dihitung, karena {gate.missing.join(", ")} tidak ditemukan. Kembalikan namanya, atau pakai riwayat versi di Google Sheet.
          </ErrorNotice>
        </div>
        <SheetLink spreadsheetId={gate.spreadsheetId} className={`${buttons.soft} ${styles.retry}`}>
          Buka Google Sheet
        </SheetLink>
        <button className={`${buttons.neutral} ${styles.retry}`} type="button" onClick={reload} disabled={reading}>
          Muat ulang
        </button>
      </PocketScreen>
    );
  }

  if (!snapshot) {
    return (
      <PocketScreen top={<>{wordmark}<div className={styles.placeholder} /></>} nav={nav}>
        {failed ? (
          <AfterLoading>
            <div className={styles.first} aria-live="polite">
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

  return <Overview {...ledger} snapshot={snapshot} userId={userId} timeZone={timeZone} />;
}

function openIncome(isSalary: boolean) {
  startIncome(isSalary);
  openNumberKeyboard();
}

type OverviewProps = Omit<ReturnType<typeof useLedger>, "snapshot"> & { snapshot: LedgerSnapshot; userId: string; timeZone: string };

function Overview({ snapshot, userId, timeZone, reading, sending, failed, queue, pending, reload }: OverviewProps) {
  const phase = useFillHold();
  // Ditentukan sekali, supaya urutan ucapannya tidak berganti saat data dimuat ulang.
  const [seed] = useState(Math.random);
  const nav = <BottomNav />;
  const wordmark = <p className={styles.wordmark}>sisain</p>;
  if (phase !== "idle") {
    return (
      <PocketScreen top={<>{wordmark}<div className={styles.placeholder} /></>} nav={nav}>
        <LoadingEnd leaving={phase === "leaving"} />
      </PocketScreen>
    );
  }

  const { ledger, readAt } = snapshot;
  const now = new Date();
  const today = todayIn(timeZone, now);
  const readTime = formatReadTime(readAt, timeZone, now);
  const liquid = ledger.accounts.filter(isLiquid);
  const all = balances(ledger.accounts, ledger.transactions);
  const total = availableMoney(ledger.accounts, ledger.transactions);
  const safety = safeToSpend(ledger, today);
  const hero = heroOf(safety, total, liquid.map(({ name }) => name));
  const amount = formatRupiah(hero.amount);
  const isShort = safety !== null && safety.free < 0;
  const isLate = safety !== null && safety.daysLeft < 0;
  const todays = groupEvents(ledger.transactions.filter(({ date }) => date === today));
  // Tanpa internet, data di HP tetap lengkap bersama catatan yang belum terkirim.
  const settled = !reading && failed !== "google";
  const unsent = queue.filter(isUnsent).length;
  const refused = queue.length - unsent;
  const bills = billsNow(ledger, today);
  const nearest = bills.overdue[0] ?? bills.upcoming[0];
  const isHappy = settled && !hero.isBad && !isLate && hero.amount > 0;

  return (
    <PocketScreen
      variant={isHappy ? "home" : "short"}
      nav={nav}
      top={
        <>
          {wordmark}
          <h1 className={`${styles.label} ${styles.reveal}`}>{hero.label}</h1>
          <p className={`${styles.reveal} ${amountSize(amount)} ${hero.isBad ? styles.negative : ""}`}>{amount}</p>
          <p className={styles.caption} aria-live="polite">
            {reading && <LoadingIcon variant="onPrimary" />}
            {failed ? `Data terakhir ${readTime}` : reading ? `Diperbarui ${readTime}, memuat yang terbaru` : hero.caption}
          </p>
          {isHappy && <TalkingSiSisa texts={speeches(ledger, today, seed)} />}
        </>
      }
    >
      <AfterLoading>
        <ReturnScroll to="/app" />
        {failed === "offline" && (
          <p className={`${warningClass} ${styles.first}`} role="status">
            {unsent ? `Sedang offline. ${unsent} transaksi dikirim saat online.` : `Sedang offline. Yang tampil adalah data terakhir pukul ${readTime}.`}
          </p>
        )}
        {!failed && unsent > 0 && (
          <div className={styles.first}>
            <p className={warningClass} role="status">
              {sending || reading ? `Mengirim ${unsent} transaksi ke Google Sheet.` : `${unsent} transaksi belum terkirim ke Google Sheet.`}
            </p>
            {!sending && !reading && (
              <button className={`${buttons.soft} ${styles.retry}`} type="button" onClick={reload}>
                Kirim sekarang
              </button>
            )}
          </div>
        )}
        {refused > 0 && (
          <Link className={`${warningClass} ${styles.issues}`} href="/app/perlu-dicek">
            {refused} transaksi tidak bisa dikirim dan belum dihitung.
          </Link>
        )}
        {failed === "google" && (
          <div className={styles.first}>
            <ErrorNotice>Google Sheet tidak bisa dibaca. Yang tampil adalah data terakhir pukul {readTime}.</ErrorNotice>
            <button className={`${buttons.soft} ${styles.retry}`} type="button" onClick={reload}>
              Coba lagi
            </button>
          </div>
        )}
        {ledger.issues.length > 0 && (
          <Link className={`${warningClass} ${styles.issues}`} href="/app/perlu-dicek">
            {ledger.issues.length} baris di Sheet perlu dicek dan belum dihitung.
          </Link>
        )}
        {!safety && liquid.length > 0 && (
          <Link className={`${infoClass} ${styles.issues} ${styles.invite}`} href="/app/perkiraan-gajian">
            Isi perkiraan gajian untuk melihat jatah harian.
          </Link>
        )}
        {safety && !isShort && safety.safe < 0 && <p className={`${infoClass} ${styles.first}`}>Jatah hari berikutnya ikut menyesuaikan.</p>}
        {isLate && (
          <section>
            <h2 className={`${styles.heading} ${styles.question}`}>Apakah gaji sudah masuk?</h2>
            <p className={styles.explanation}>Perkiraannya {formatShortDate(ledger.nextPayday!)}. Catat gaji untuk memulai periode baru.</p>
            <div className={styles.shortcuts}>
              <Link className={`${buttons.neutral} ${styles.wide}`} href="/app/perkiraan-gajian">
                Belum, ubah tanggal
              </Link>
              <Link className={`${buttons.success} ${styles.answer}`} href="/app/uang-masuk" onClick={() => openIncome(true)}>
                Catat gaji
              </Link>
            </div>
          </section>
        )}
        {isShort && (
          <section>
            <h2 className={`${styles.heading} ${styles.question}`}>Yang bikin kurang</h2>
            <ul className={styles.list}>
              <li className={rowClass}>
                <RowText title="Uang yang ada" detail={listAccounts(safety.accounts)} />
                <MoneyText amount={safety.money} />
              </li>
              {safety.dueCount > 0 && (
                <li className={rowClass}>
                  <RowText title="Harus dibayar sebelum gajian" detail={`${safety.dueCount} tagihan`} />
                  <MoneyText amount={safety.due} />
                </li>
              )}
            </ul>
          </section>
        )}
        {liquid.length > 0 && (isShort || !isLate) && (
          <div className={styles.shortcuts}>
            {isShort && safety.dueCount > 0 && (
              <Link className={`${buttons.primary} ${styles.answer}`} href="/app/tagihan">
                Lihat tagihan
              </Link>
            )}
            {!isShort && canWithdraw(ledger.accounts) && (
              <Link className={buttons.soft} href="/app/tarik-tunai" onClick={openNumberKeyboard}>
                Tarik tunai
              </Link>
            )}
            {!isLate && (
              <Link className={buttons.income} href="/app/uang-masuk" onClick={() => openIncome(false)}>
                Uang masuk
              </Link>
            )}
          </div>
        )}
        {isShort && <h2 className={`${styles.heading} ${styles.balances}`}>Saldo</h2>}
        <ul className={styles.accounts}>
          {liquid.map(({ name }) => (
            <li key={name}>
              <Link className={`${rowClass} ${styles.account}`} href="/app/riwayat" onClick={() => startHistory(userId, name)}>
                <RowText title={accountLabel(name)} />
                <MoneyText amount={all.get(name)!} />
              </Link>
            </li>
          ))}
          {nearest && !isShort && (
            <li>
              <Link className={rowClass} href="/app/tagihan">
                {nearest.date < today ? (
                  <RowText title={nearest.bill.name} problem={`Lewat ${daysBetween(nearest.date, today)} hari`} />
                ) : (
                  <RowText title={nearest.bill.name} due={`Jatuh tempo ${formatShortDate(nearest.date)}`} />
                )}
                <MoneyText amount={nearest.bill.amount} />
              </Link>
            </li>
          )}
        </ul>
        <div className={styles.header}>
          <h2 className={styles.heading}>Hari ini</h2>
          {ledger.transactions.length > 0 && (
            <Link className={styles.history} href="/app/riwayat" onClick={() => startHistory()}>
              Lihat riwayat
            </Link>
          )}
        </div>
        {todays.length ? (
          <ul className={styles.list}>
            {todays.map((rows, index) => (
              <TransactionRow key={rows[0]!.id ?? index} event={{ rows, balance: null }} pending={pending} onOpen={(id) => openTransaction(snapshot, id, "/app")} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Belum ada transaksi.</p>
        )}
      </AfterLoading>
    </PocketScreen>
  );
}
