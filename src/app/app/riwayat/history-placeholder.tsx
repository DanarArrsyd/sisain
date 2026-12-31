import { ScreenTitle } from "@/components/screen-title";
import styles from "./history-screen.module.css";

/** Setinggi bulan dan kotak totalnya, supaya saku tidak bergeser saat isinya muncul. */
export function HistoryPlaceholder() {
  return (
    <>
      <ScreenTitle>Riwayat</ScreenTitle>
      <div className={styles.placeholder} />
    </>
  );
}
