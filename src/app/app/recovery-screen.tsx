import Link from "next/link";
import buttons from "@/components/button.module.css";
import { ErrorNotice } from "@/components/notice";
import { PocketScreen } from "@/components/pocket-screen";
import { driveMessages, type DriveResult } from "@/server/google/drive-result";
import { RecoveryButton } from "./recovery-button";
import styles from "./recovery-screen.module.css";

const top = <h1 className={styles.title}>Google Sheet</h1>;

export function TrashedScreen({ userId, fileName, onDone }: { userId: string; fileName: string; onDone: () => void }) {
  return (
    <PocketScreen top={top}>
      <h2 className={styles.heading}>Sheet ada di Sampah</h2>
      <p className={styles.body}>
        File {fileName} ada di Sampah Google Drive. Datanya masih utuh. Pulihkan untuk melanjutkan.
      </p>
      <div className={styles.spacer} />
      <RecoveryButton userId={userId} action="restore" onDone={onDone}>Pulihkan Sheet</RecoveryButton>
      <a className={`${buttons.neutral} ${styles.second}`} href="https://drive.google.com/drive/trash" target="_blank" rel="noreferrer">
        Buka Google Drive
      </a>
    </PocketScreen>
  );
}

export function MissingScreen({ userId, fileName, onDone }: { userId: string; fileName: string; onDone: () => void }) {
  return (
    <PocketScreen top={top}>
      <h2 className={styles.heading}>Sheet sudah dihapus permanen</h2>
      <p className={styles.body}>File {fileName} tidak bisa dipulihkan lagi. Sheet baru akan mulai kosong.</p>
      <div className={styles.spacer} />
      <RecoveryButton userId={userId} action="start-over" onDone={onDone}>Buat Sheet baru</RecoveryButton>
      <Link className={`${buttons.neutral} ${styles.second}`} href="/app/akun">
        Nanti saja
      </Link>
    </PocketScreen>
  );
}

export function InterruptedScreen({ result }: { result?: DriveResult }) {
  return (
    <PocketScreen top={top}>
      <h2 className={styles.heading}>Koneksi Google terputus</h2>
      <p className={styles.body}>Data di Sheet tetap aman. Hubungkan ulang supaya transaksi baru bisa tersimpan.</p>
      <div className={styles.spacer} />
      {result && (
        <div className={styles.notice}>
          <ErrorNotice>{driveMessages[result]}</ErrorNotice>
        </div>
      )}
      <form action="/api/google/connect" method="post">
        <button className={buttons.primary} type="submit">
          Hubungkan ulang
        </button>
      </form>
    </PocketScreen>
  );
}
