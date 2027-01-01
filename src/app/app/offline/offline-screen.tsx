"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import buttons from "@/components/button.module.css";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { openSaved, useSavedLedger } from "@/offline/use-ledger";
import { ExpenseScreen } from "../catat/expense-screen";
import { HomeScreen } from "../home-screen";
import { MoreScreen } from "../lainnya/more-screen";
import AppLoading from "../loading";
import { PaydayScreen } from "../perkiraan-gajian/payday-screen";
import { TransferScreen } from "../pindah/transfer-screen";
import { HistoryScreen } from "../riwayat/history-screen";
import { AccountsScreen } from "../saldo/accounts-screen";
import { BillsScreen } from "../tagihan/bills-screen";
import { EditBillScreen, NewBillScreen } from "../tagihan/bill-form";
import { WithdrawalScreen } from "../tarik-tunai/withdrawal-screen";
import { DetailScreen } from "../transaksi/detail-screen";
import { EditScreen } from "../transaksi/ubah/edit-screen";
import { IncomeScreen } from "../uang-masuk/income-screen";
import styles from "./offline-screen.module.css";

const HOME = "/app";
const screens: Record<string, (userId: string, spreadsheetId: string) => ReactNode> = {
  "/app/catat": () => <ExpenseScreen />,
  "/app/tarik-tunai": () => <WithdrawalScreen />,
  "/app/uang-masuk": () => <IncomeScreen />,
  "/app/pindah": () => <TransferScreen />,
  "/app/lainnya": (_, spreadsheetId) => <MoreScreen spreadsheetId={spreadsheetId} />,
  "/app/perkiraan-gajian": (userId) => <PaydayScreen userId={userId} />,
  "/app/tagihan": (userId) => <BillsScreen userId={userId} />,
  "/app/tagihan/tambah": () => <NewBillScreen />,
  "/app/tagihan/ubah": () => <EditBillScreen />,
  "/app/riwayat": (userId) => <HistoryScreen userId={userId} />,
  "/app/transaksi": () => <DetailScreen />,
  "/app/transaksi/ubah": () => <EditScreen />,
  "/app/saldo": (userId) => <AccountsScreen userId={userId} />,
};
const isAvailable = (path: string) => path === HOME || Object.hasOwn(screens, path);

/** Ditampilkan service worker di alamat mana pun saat server tidak bisa dihubungi. Isinya hanya dari HP. */
export function OfflineScreen() {
  const path = usePathname();
  const snapshot = useSavedLedger();
  // Undefined berarti HP belum selesai dibaca.
  const [userId, setUserId] = useState<string | null>();

  useEffect(() => {
    void openSaved().then(setUserId);
  }, []);

  const needsServer = userId === null || !isAvailable(path);
  useEffect(() => {
    // Form yang sedang diisi tidak boleh hilang karena halamannya dimuat ulang.
    const onOnline = () => (needsServer || path === HOME) && window.location.reload();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [needsServer, path]);

  /** Perpindahan antar layar yang ada di sini tidak butuh server, jadi halamannya tidak perlu dimuat ulang. */
  function navigate(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    if (!link || link.origin !== window.location.origin || !isAvailable(link.pathname)) return;
    event.preventDefault();
    window.history.pushState(null, "", link.pathname);
  }

  if (userId === undefined) return <AppLoading />;
  if (userId === null || !isAvailable(path)) return <NeedsInternet home={userId !== null} onNavigate={navigate} />;
  return (
    <div onClickCapture={navigate}>
      {screens[path]?.(userId, snapshot?.spreadsheetId ?? "") ?? (
        <HomeScreen userId={userId} timeZone={snapshot?.timeZone ?? "Asia/Jakarta"} fileName="Keuangan" offlinePage />
      )}
    </div>
  );
}

function NeedsInternet({ home, onNavigate }: { home: boolean; onNavigate: (event: MouseEvent) => void }) {
  return (
    <div onClickCapture={onNavigate}>
      <PocketScreen top={<ScreenTitle>Sedang offline</ScreenTitle>}>
        <div className={styles.notice}>
          <ErrorNotice>Butuh internet untuk membuka halaman ini.</ErrorNotice>
        </div>
        <button className={home ? buttons.soft : buttons.primary} type="button" onClick={() => window.location.reload()}>
          Coba lagi
        </button>
        {home && (
          <Link className={`${buttons.primary} ${styles.home}`} href={HOME}>
            Ke Beranda
          </Link>
        )}
      </PocketScreen>
    </div>
  );
}
