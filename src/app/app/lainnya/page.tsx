import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { BottomNav } from "@/components/bottom-nav";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { AfterLoading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { SheetLink } from "../sheet-link";
import styles from "./page.module.css";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className={styles.icon} width="24" height="24" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Isi menu bertambah mengikuti fitur yang sudah jadi. */
export default async function MorePage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const connection = await getConnection(user);
  if (connection?.step !== "done" || !connection.spreadsheetId) redirect("/app");

  return (
    <PocketScreen top={<ScreenTitle>Lainnya</ScreenTitle>} nav={<BottomNav />}>
      <AfterLoading>
        <h2 className={styles.heading}>Data</h2>
        <SheetLink spreadsheetId={connection.spreadsheetId} className={rowClass}>
          <Icon>
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <path d="M4 10h16M10 10v10" />
          </Icon>
          <RowText title="Buka Google Sheet" />
          <span className={styles.value}>Tersambung</span>
          <Chevron />
        </SheetLink>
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
