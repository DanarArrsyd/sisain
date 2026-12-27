import { useId } from "react";
import styles from "./choice-chips.module.css";

type Props = { label: string; options: readonly string[]; value: string | null; onChange: (value: string) => void; onMore?: () => void; error?: string };

/** Pilihan tunggal. Yang terpilih ditandai warna, garis tebal, dan aria-pressed. */
export function ChoiceChips({ label, options, value, onChange, onMore, error }: Props) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <h2 id={id} className={styles.label}>
        {label}
      </h2>
      <div className={styles.chips}>
        {options.map((option) => (
          <button key={option} type="button" className={styles.chip} aria-pressed={option === value} onClick={() => onChange(option)}>
            {option}
          </button>
        ))}
        {onMore && (
          <button type="button" className={styles.chip} onClick={onMore}>
            Lainnya
          </button>
        )}
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
