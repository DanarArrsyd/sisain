import { redirect } from "next/navigation";
import { getProfileName, getSessionUser } from "@/server/auth/session";
import { isDriveConnected } from "@/server/google/connection";
import { isDriveResult } from "@/server/google/drive-result";
import { spreadsheetName } from "@/server/sheet/spreadsheet-name";
import { ConnectScreen } from "./connect-screen";
import { LoginScreen } from "./login-screen";

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const [user, { masuk, drive }] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) return <LoginScreen result={masuk === "gagal" || masuk === "batal" ? masuk : undefined} />;

  const [connected, name] = await Promise.all([isDriveConnected(user), getProfileName(user)]);
  // Sementara ke Akun Google sampai pembuatan Sheet ada di 1c.
  if (connected) redirect("/app/akun");

  return <ConnectScreen fileName={spreadsheetName(name)} result={isDriveResult(drive) ? drive : undefined} />;
}
