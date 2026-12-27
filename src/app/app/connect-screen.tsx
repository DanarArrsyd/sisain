import Link from "next/link";
import buttons from "@/components/button.module.css";
import { RowText, rowClass } from "@/components/list-row";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { StepTitle } from "@/components/step-title";
import { driveMessages, type DriveResult } from "@/server/google/drive-result";
import styles from "./connect-screen.module.css";

export function ConnectScreen({ fileName, result }: { fileName: string; result?: DriveResult }) {
  return (
    <PocketScreen top={<StepTitle step={1}>Hubungkan Google Drive</StepTitle>}>
      <h2 className={styles.heading}>Yang dibuat Sisain</h2>
      <div className={rowClass}>
        <RowText title="Folder Sisain" detail="Di My Drive" />
      </div>
      <div className={rowClass}>
        <RowText title={fileName} detail="Google Sheet, bisa dibuka dan diedit kapan saja" />
      </div>
      <h2 className={styles.limits}>Batas aksesnya</h2>
      <p className={styles.body}>
        Sisain hanya bisa membuka file yang dibuatnya sendiri. File lain di Google Drive tidak terlihat.
      </p>
      <div className={styles.spacer} />
      {result && (
        <div className={styles.notice}>
          <ErrorNotice>{driveMessages[result]}</ErrorNotice>
        </div>
      )}
      <form action="/api/google/connect" method="post">
        <button className={buttons.primary} type="submit">
          Hubungkan Google Drive
        </button>
      </form>
      <Link className={`${buttons.neutral} ${styles.later}`} href="/app/akun">
        Nanti saja
      </Link>
    </PocketScreen>
  );
}
