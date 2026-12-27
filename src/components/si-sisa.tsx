import styles from "./si-sisa.module.css";

/** Bentuk dan warnanya sama dengan aset brand. Ditulis langsung supaya matanya bisa berkedip. */
export function SiSisa({ size }: { size: number }) {
  return (
    <svg className={styles.body} width={size} height={size} viewBox="0 0 232 232" aria-hidden="true">
      <circle className={styles.coin} cx="116" cy="116" r="116" />
      <g className={styles.eyes}>
        <circle className={styles.white} cx="78" cy="88" r="25" />
        <circle className={styles.white} cx="154" cy="88" r="25" />
        <circle className={styles.pupil} cx="71" cy="81" r="13" />
        <circle className={styles.pupil} cx="147" cy="81" r="13" />
      </g>
    </svg>
  );
}
