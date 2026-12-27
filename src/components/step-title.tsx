import styles from "./step-title.module.css";

export function StepTitle({ step, children }: { step: 1 | 2 | 3; children: string }) {
  return (
    <>
      <p className={styles.step}>Langkah {step} dari 3</p>
      <h1 className={styles.title}>{children}</h1>
    </>
  );
}
