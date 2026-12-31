"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import buttons from "@/components/button.module.css";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { AfterLoading, Loading } from "@/components/loading";
import { LoadingIcon } from "@/components/loading-icon";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { isUnsent } from "@/domain/queue";
import { useLedger } from "@/offline/use-ledger";
import { SheetLink } from "../sheet-link";
import { RefusedRow } from "./refused-row";
import styles from "./issues-screen.module.css";

export function IssuesScreen({ userId, sheetIds, mainTab }: { userId: string; sheetIds: Record<string, number>; mainTab: string }) {
  const router = useRouter();
  const { snapshot, gate, queue, reading, failed, reload } = useLedger(userId);
  const refused = queue.filter((item) => !isUnsent(item));
  const issues = snapshot?.ledger.issues ?? [];

  // Keadaan seperti Sheet di Sampah ditangani Beranda.
  useEffect(() => {
    if (gate) router.replace("/app");
  }, [gate, router]);

  return (
    <PocketScreen top={<ScreenTitle back="/app">Perlu dicek</ScreenTitle>}>
      {!snapshot && !failed ? (
        <Loading>Membaca Google Sheet</Loading>
      ) : (
        <AfterLoading>
          {refused.length > 0 && (
            <>
              <p className={styles.intro}>{refused.length} transaksi di HP tidak bisa dikirim dan belum dihitung.</p>
              <ul className={styles.list}>
                {refused.map((item) => (
                  <RefusedRow key={item.entry.id} item={item} />
                ))}
              </ul>
            </>
          )}
          {snapshot && (issues.length > 0 || !refused.length) && (
            <p className={styles.intro} aria-live="polite">
              {issues.length
                ? `${issues.length} baris di Sheet belum dihitung. Perbaiki langsung di Sheet, lalu muat ulang.`
                : "Semua baris di Sheet sudah dihitung."}
            </p>
          )}
          {snapshot && (
            <ul className={styles.list}>
              {issues.map(({ tab, row, problem }) => (
                <li key={`${tab}-${row}`}>
                  <SheetLink spreadsheetId={snapshot.spreadsheetId} range={{ sheetId: sheetIds[tab]!, row }} className={rowClass}>
                    <RowText title={tab === mainTab ? `Baris ${row}` : `Tab ${tab}, baris ${row}`} problem={problem} />
                    <Chevron />
                  </SheetLink>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.spacer} />
          {failed && (
            <div className={styles.notice}>
              <ErrorNotice>Google Sheet tidak bisa dibaca. Periksa internet, lalu coba lagi.</ErrorNotice>
            </div>
          )}
          {snapshot && (
            <SheetLink spreadsheetId={snapshot.spreadsheetId} className={buttons.primary}>
              Buka Google Sheet
            </SheetLink>
          )}
          <button className={`${buttons.soft} ${styles.reload}`} type="button" onClick={reload} disabled={reading}>
            {reading && <LoadingIcon variant="button" />}
            {reading ? "Memuat" : "Muat ulang"}
          </button>
        </AfterLoading>
      )}
    </PocketScreen>
  );
}
