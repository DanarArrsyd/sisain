import Link from "next/link";
import { redirect } from "next/navigation";
import { Chevron, RowText, StatusPill, rowClass } from "@/components/list-row";
import { PocketScreen } from "@/components/pocket-screen";
import { getProfile, getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { DisconnectRow } from "./disconnect-row";
import styles from "./page.module.css";
import { TimeZoneRow } from "./time-zone-row";

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const [connection, { timeZone }] = await Promise.all([getConnection(user), getProfile(user)]);
  const ready = connection?.step === "done";

  return (
    <PocketScreen top={<h1 className={styles.title}>Akun Google</h1>}>
      <h2 className={styles.email}>{user.email}</h2>
      <TimeZoneRow current={timeZone} />
      <div className={rowClass}>
        <RowText title="Google Drive" detail={connection?.folderId ? "Folder Sisain" : undefined} />
        <StatusPill tone={connection ? "success" : "neutral"}>{connection ? "Tersambung" : "Belum tersambung"}</StatusPill>
      </div>
      {!ready && (
        <Link className={rowClass} href="/app">
          <RowText title={connection ? "Lanjutkan membuat Google Sheet" : "Hubungkan Google Drive"} />
          <Chevron />
        </Link>
      )}
      {connection && <DisconnectRow />}
      <form action="/auth/logout" method="post">
        <button className={rowClass} type="submit">
          <RowText title="Keluar" />
          <Chevron />
        </button>
      </form>
    </PocketScreen>
  );
}
