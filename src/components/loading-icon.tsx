import styles from "./loading-icon.module.css";

type Variant = "large" | "button" | "onPrimary";

/** Bentuknya sama dengan public/icons/icon.svg. Jahitan dan latarnya dilepas di ukuran kecil supaya tetap terbaca. */
function Artwork({ variant }: { variant: Variant }) {
  return (
    <svg className={styles.art} viewBox={variant === "onPrimary" ? "96 80 320 352" : "0 0 512 512"} aria-hidden="true">
      {variant !== "onPrimary" && <rect className={styles.tile} width="512" height="512" rx="115" />}
      <circle className={styles.coin} cx="256" cy="204" r="116" />
      <g className={styles.eyes}>
        <circle className={styles.white} cx="218" cy="176" r="24" />
        <circle className={styles.white} cx="294" cy="176" r="24" />
        <circle className={styles.pupil} cx="225" cy="169" r="13" />
        <circle className={styles.pupil} cx="301" cy="169" r="13" />
      </g>
      <path className={styles.pocket} d="M112 232A16 16 0 0 1 128 216H384A16 16 0 0 1 400 232V308A116 116 0 0 1 284 424H228A116 116 0 0 1 112 308Z" />
      {variant === "large" && <path className={styles.stitch} d="M150 262H362" strokeWidth="14" strokeLinecap="round" strokeDasharray="26 36" />}
    </svg>
  );
}

/** Ikon Sisain yang terisi dari bawah. Varian kecilnya untuk isi tombol dan di samping teks di atas biru. */
export function LoadingIcon({ variant = "large" }: { variant?: Variant }) {
  return (
    <span className={styles[variant]} aria-hidden="true">
      <span className={styles.empty}>
        <Artwork variant={variant} />
      </span>
      {/* Isian varian besar dijalankan oleh Loading. */}
      <span className={styles.layer} data-running={variant === "large" ? undefined : ""}>
        <span className={styles.window}>
          <span className={styles.full}>
            <Artwork variant={variant} />
          </span>
        </span>
      </span>
    </span>
  );
}
