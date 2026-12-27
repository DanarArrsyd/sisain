import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import buttons from "@/components/button.module.css";
import { PocketScreen } from "@/components/pocket-screen";
import { StepTitle } from "@/components/step-title";
import { getProfile, getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { spreadsheetName } from "@/server/sheet/spreadsheet-name";
import styles from "./page.module.css";

export default async function SheetReadyPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const [connection, { name }] = await Promise.all([getConnection(user), getProfile(user)]);
  if (connection?.step !== "done" || !connection.spreadsheetId) redirect("/app");

  return (
    <PocketScreen
      variant="medium"
      top={
        <>
          <StepTitle step={3}>Sheet sudah jadi</StepTitle>
          <Image className={styles.mascot} src="/brand/si-sisa-depan.svg" alt="" width={140} height={140} priority />
        </>
      }
    >
      <h2 className={styles.heading}>{spreadsheetName(name)}</h2>
      <p className={styles.body}>Ada di Google Drive, folder Sisain. Boleh diganti nama atau dipindahkan.</p>
      <div className={styles.spacer} />
      <Link className={buttons.primary} href="/app/saldo-awal">
        Isi saldo awal
      </Link>
      <a
        className={`${buttons.soft} ${styles.open}`}
        href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(connection.spreadsheetId)}`}
        target="_blank"
        rel="noreferrer"
      >
        Buka Google Sheet
      </a>
    </PocketScreen>
  );
}
