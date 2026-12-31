import { useId } from "react";
import styles from "./switch-row.module.css";

type Props = { title: string; detail: string; checked: boolean; onChange: (checked: boolean) => void };

/** Seluruh barisnya bisa disentuh. */
export function SwitchRow({ title, detail, checked, onChange }: Props) {
  const id = useId();
  return (
    <button className={styles.row} type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-title`} aria-describedby={`${id}-detail`} onClick={() => onChange(!checked)}>
      <span className={styles.text}>
        <span id={`${id}-title`} className={styles.title}>
          {title}
        </span>
        <span id={`${id}-detail`} className={styles.detail}>
          {detail}
        </span>
      </span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </button>
  );
}
