import Link from "next/link";
import { redirect } from "next/navigation";
import { Chevron, RowText, StatusPill, rowClass } from "@/components/list-row";
import { AfterLoading } from "@/components/loading";
import { PocketScreen } from "@/components/pocket-screen";
import { ScreenTitle } from "@/components/screen-title";
import { getProfile, getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { DisconnectRow } from "./disconnect-row";
import { LogoutRow } from "./logout-row";
import styles from "./page.module.css";
import { TimeZoneRow } from "./time-zone-row";

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const [connection, { timeZone }] = await Promise.all([getConnection(user), getProfile(user)]);
  const ready = connection?.step === "done";

  return (
    <PocketScreen top={<ScreenTitle back={ready ? "/app/lainnya" : undefined}>Akun Google</ScreenTitle>}>
      <AfterLoading>
        <h2 className={styles.email}>{user.email}</h2>
        <TimeZoneRow userId={user.id} current={timeZone} />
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
        {connection && <DisconnectRow userId={user.id} />}
        <LogoutRow userId={user.id} />
      </AfterLoading>
    </PocketScreen>
  );
}
