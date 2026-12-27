"use client";

import buttons from "@/components/button.module.css";
import { ErrorNotice } from "@/components/notice";
import { failureMessages, useAction } from "@/components/use-action";
import styles from "./recovery-screen.module.css";

export function RecoveryButton({ action, children, onDone }: { action: "restore" | "start-over"; children: string; onDone: () => void }) {
  const { run, pending, failure } = useAction("/api/sheet/restore", onDone);
  return (
    <>
      {failure && (
        <div className={styles.notice}>
          <ErrorNotice>{failureMessages[failure]}</ErrorNotice>
        </div>
      )}
      <button className={buttons.primary} type="button" disabled={pending} onClick={() => run({ action })}>
        {children}
      </button>
    </>
  );
}
