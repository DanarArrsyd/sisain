"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import buttons from "@/components/button.module.css";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { openSaved, useSavedLedger } from "@/offline/use-ledger";
import { ExpenseScreen } from "../catat/expense-screen";
import { HomeScreen } from "../home-screen";
import AppLoading from "../loading";
import { WithdrawalScreen } from "../tarik-tunai/withdrawal-screen";
import styles from "./offline-screen.module.css";

const HOME = "/app";
const available = [HOME, "/app/catat", "/app/tarik-tunai"];

/** Ditampilkan service worker di alamat mana pun saat server tidak bisa dihubungi. Isinya hanya dari HP. */
export function OfflineScreen() {
  const path = usePathname();
  const snapshot = useSavedLedger();
  // Undefined berarti HP belum selesai dibaca.
  const [userId, setUserId] = useState<string | null>();

  useEffect(() => {
    void openSaved().then(setUserId);
  }, []);

  const needsServer = userId === null || !available.includes(path);
  useEffect(() => {
    // Form yang sedang diisi tidak boleh hilang karena halamannya dimuat ulang.
    const onOnline = () => (needsServer || path === HOME) && window.location.reload();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [needsServer, path]);

  /** Perpindahan antar layar yang ada di sini tidak butuh server, jadi halamannya tidak perlu dimuat ulang. */
  function navigate(event: MouseEvent) {
    const link = (event.target as Element).closest("a");
    if (!link || link.origin !== window.location.origin || !available.includes(link.pathname)) return;
    event.preventDefault();
    window.history.pushState(null, "", link.pathname);
  }

  if (userId === undefined) return <AppLoading />;
  if (userId === null || !available.includes(path)) return <NeedsInternet home={userId !== null} onNavigate={navigate} />;
  return (
    <div onClickCapture={navigate}>
      {path === "/app/catat" ? (
        <ExpenseScreen />
      ) : path === "/app/tarik-tunai" ? (
        <WithdrawalScreen />
      ) : (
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
