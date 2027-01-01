"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import buttons from "@/components/button.module.css";
import { openNumberKeyboard } from "@/components/keyboard";
import { Chevron, RowText, rowClass } from "@/components/list-row";
import { AfterLoading, Loading } from "@/components/loading";
import { MoneyText } from "@/components/money-text";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { accountLabel, accountTypeLabels } from "@/domain/account-label";
import { balances, isLiquid } from "@/domain/ledger";
import { useLedger } from "@/offline/use-ledger";
import { startHistory } from "../riwayat/history-filter";
import styles from "./accounts-screen.module.css";

export function AccountsScreen({ userId }: { userId: string }) {
  const router = useRouter();
  const { snapshot, gate, failed, reload } = useLedger(userId);

  // Keadaan seperti Sheet di Sampah ditangani Beranda.
  useEffect(() => {
    if (gate) router.replace("/app");
  }, [gate, router]);

  const top = <ScreenTitle back="/app/lainnya">Akun dan saldo</ScreenTitle>;
  if (!snapshot) {
    return (
      <PocketScreen top={top}>
        {failed ? (
          <AfterLoading>
            <div className={styles.notice}>
              <ErrorNotice>Google Sheet tidak bisa dibaca. Periksa internet, lalu coba lagi.</ErrorNotice>
            </div>
            <button className={buttons.soft} type="button" onClick={reload}>
              Coba lagi
            </button>
          </AfterLoading>
        ) : (
          <Loading>Membaca Google Sheet</Loading>
        )}
      </PocketScreen>
    );
  }

  const { accounts, transactions } = snapshot.ledger;
  const liquid = accounts.filter(isLiquid);
  const all = balances(accounts, transactions);
  return (
    <PocketScreen top={top}>
      <AfterLoading>
        <div className={styles.header}>
          <h2 className={styles.heading}>Uang yang ada</h2>
          <Link className={styles.add} href="/app/tambah-akun">
            Tambah
          </Link>
        </div>
        <ul className={styles.list}>
          {liquid.map(({ name, type, counted }) => (
            <li key={name}>
              <Link className={rowClass} href="/app/riwayat" onClick={() => startHistory(userId, name)}>
                <RowText title={accountLabel(name)} detail={`${accountTypeLabels[type]}${counted ? "" : ", tidak ikut dihitung"}`} />
                <MoneyText amount={all.get(name)!} />
                <Chevron />
              </Link>
            </li>
          ))}
        </ul>
        <div className={styles.spacer} />
        <div className={styles.actions}>
          {liquid.length > 1 && (
            <Link className={buttons.soft} href="/app/pindah" onClick={openNumberKeyboard}>
              Pindah saldo
            </Link>
          )}
          {liquid.length > 0 && (
            <Link className={buttons.primary} href="/app/cocokkan-saldo" onClick={openNumberKeyboard}>
              Cocokkan saldo
            </Link>
          )}
        </div>
      </AfterLoading>
    </PocketScreen>
  );
}
