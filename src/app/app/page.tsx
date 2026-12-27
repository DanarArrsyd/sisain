import { redirect } from "next/navigation";
import { getProfile, getSessionUser, type SessionUser } from "@/server/auth/session";
import { GoogleDisconnectedError } from "@/server/google/api";
import { getConnection } from "@/server/google/connection";
import { isDriveResult } from "@/server/google/drive-result";
import { hasAccounts } from "@/server/sheet/initial-balance";
import { spreadsheetName } from "@/server/sheet/spreadsheet-name";
import { ConnectScreen } from "./connect-screen";
import { LoginScreen } from "./login-screen";
import { SetupScreen } from "./setup-screen";

/** Akun Google menggantikan Beranda sampai tahap 2, dan layar pemulihan Sheet sampai 1e. */
async function nextScreen(user: SessionUser) {
  try {
    return (await hasAccounts(user)) ? "/app/akun" : "/app/sheet-selesai";
  } catch (error) {
    if (!(error instanceof GoogleDisconnectedError)) console.error("Sheet tidak bisa dibaca:", error instanceof Error ? error.name : "tidak dikenal");
    return "/app/akun";
  }
}

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const [user, { masuk, drive }] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) return <LoginScreen result={masuk === "gagal" || masuk === "batal" ? masuk : undefined} />;

  const [connection, { name }] = await Promise.all([getConnection(user), getProfile(user)]);
  if (connection?.step === "done") redirect(await nextScreen(user));

  const fileName = spreadsheetName(name);
  if (connection) return <SetupScreen fileName={fileName} firstStep={connection.step} />;
  return <ConnectScreen fileName={fileName} result={isDriveResult(drive) ? drive : undefined} />;
}
