import Link from "next/link";
import { redirect } from "next/navigation";
import { Chevron, RowText, StatusPill, rowClass } from "@/components/list-row";
import { PocketScreen } from "@/components/pocket-screen";
import { getSessionUser } from "@/server/auth/session";
import { isDriveConnected } from "@/server/google/connection";
import styles from "./page.module.css";

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const connected = await isDriveConnected(user);

  return (
    <PocketScreen top={<h1 className={styles.title}>Akun Google</h1>}>
      <h2 className={styles.email}>{user.email}</h2>
      <div className={rowClass}>
        <RowText title="Google Drive" />
        <StatusPill tone={connected ? "success" : "neutral"}>{connected ? "Tersambung" : "Belum tersambung"}</StatusPill>
      </div>
      {!connected && (
        <Link className={rowClass} href="/app">
          <RowText title="Hubungkan Google Drive" />
          <Chevron />
        </Link>
      )}
      <form action="/auth/logout" method="post">
        <button className={rowClass} type="submit">
          <RowText title="Keluar" />
          <Chevron />
        </button>
      </form>
    </PocketScreen>
  );
}
