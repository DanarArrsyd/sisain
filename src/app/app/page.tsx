import { redirect } from "next/navigation";
import { getProfile, getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { isDriveResult } from "@/server/google/drive-result";
import { spreadsheetName } from "@/server/sheet/spreadsheet-name";
import { ConnectScreen } from "./connect-screen";
import { LoginScreen } from "./login-screen";
import { SetupScreen } from "./setup-screen";

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const [user, { masuk, drive }] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) return <LoginScreen result={masuk === "gagal" || masuk === "batal" ? masuk : undefined} />;

  const [connection, { name }] = await Promise.all([getConnection(user), getProfile(user)]);
  // Sementara ke Akun Google sampai Beranda ada di tahap 2.
  if (connection?.step === "done") redirect("/app/akun");

  const fileName = spreadsheetName(name);
  if (connection) return <SetupScreen fileName={fileName} firstStep={connection.step} />;
  return <ConnectScreen fileName={fileName} result={isDriveResult(drive) ? drive : undefined} />;
}
