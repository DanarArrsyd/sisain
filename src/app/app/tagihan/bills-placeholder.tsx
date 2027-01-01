import { ScreenTitle } from "@/components/screen-title";
import styles from "./bills-screen.module.css";

/** Setinggi total dan keterangannya, supaya saku tidak bergeser saat isinya muncul. */
export function BillsPlaceholder() {
  return (
    <>
      <ScreenTitle>Tagihan</ScreenTitle>
      <div className={styles.placeholder} />
    </>
  );
}
