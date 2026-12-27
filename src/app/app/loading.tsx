"use client";

import { BottomNav, navWasShown } from "@/components/bottom-nav";
import { Loading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import styles from "./home-screen.module.css";

/** Saat app baru dibuka, layarnya bisa login atau Beranda. Menu hanya tampil kalau sebelumnya sudah tampil. */
export default function AppLoading() {
  return (
    <PocketScreen top={<><p className={styles.wordmark}>sisain</p><div className={styles.placeholder} /></>} nav={navWasShown() ? <BottomNav /> : undefined}>
      <Loading>Memuat</Loading>
    </PocketScreen>
  );
}
