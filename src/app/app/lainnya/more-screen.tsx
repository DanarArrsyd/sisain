import Link from "next/link";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { AfterLoading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { SheetLink } from "../sheet-link";
import { AccountCount } from "./account-count";
import { HistoryLink } from "./history-link";
import { PaydayValue } from "./payday-value";
import styles from "./page.module.css";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.icon} width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Isi menu bertambah mengikuti fitur yang sudah jadi. Dipakai juga oleh halaman offline. */
export function MoreScreen({ spreadsheetId }: { spreadsheetId: string }) {
  return (
    <PocketScreen top={<ScreenTitle>Lainnya</ScreenTitle>} nav={<BottomNav />}>
      <AfterLoading>
        <h2 className={styles.heading}>Data</h2>
        <HistoryLink className={rowClass}>
          <Icon>
            <path d="M4 12a8 8 0 1 0 2.6-5.9" />
            <path d="M4 4v4h4M12 8v4.5l3 1.8" />
          </Icon>
          <RowText title="Riwayat" />
          <Chevron />
        </HistoryLink>
        <SheetLink spreadsheetId={spreadsheetId} className={rowClass}>
          <Icon>
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <path d="M4 10h16M10 10v10" />
          </Icon>
          <RowText title="Buka Google Sheet" />
          <span className={styles.value}>Tersambung</span>
          <Chevron />
        </SheetLink>
        <h2 className={styles.heading}>Atur uang</h2>
        <Link className={rowClass} href="/app/saldo">
          <Icon>
            <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
            <path d="M3.5 10h17M7 14.5h4" />
          </Icon>
          <RowText title="Akun dan saldo" />
          <AccountCount className={styles.value} />
          <Chevron />
        </Link>
        <Link className={rowClass} href="/app/perkiraan-gajian">
          <Icon>
            <rect x="4" y="5" width="16" height="15" rx="3" />
            <path d="M4 10h16M8 3v4M16 3v4" />
          </Icon>
          <RowText title="Perkiraan gajian" />
          <PaydayValue className={styles.value} />
          <Chevron />
        </Link>
        <h2 className={styles.heading}>App</h2>
        <Link className={rowClass} href="/app/akun">
          <Icon>
            <circle cx="12" cy="8.5" r="4" /><path d="M4.5 20c1-3.8 4-5.5 7.5-5.5s6.5 1.7 7.5 5.5" />
          </Icon>
          <RowText title="Akun Google" />
          <Chevron />
        </Link>
      </AfterLoading>
    </PocketScreen>
  );
}
