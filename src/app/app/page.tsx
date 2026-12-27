import { redirect } from "next/navigation";
import { getProfile, getSessionUser } from "@/server/auth/session";
import { GoogleDisconnectedError } from "@/server/google/api";
import { getConnection, isInterrupted } from "@/server/google/connection";
import { isDriveResult } from "@/server/google/drive-result";
import { getSheetStatus } from "@/server/sheet/initial-balance";
import { spreadsheetName } from "@/server/sheet/spreadsheet-name";
import { ConnectScreen } from "./connect-screen";
import { LoginScreen } from "./login-screen";
import { InterruptedScreen, MissingScreen, TrashedScreen } from "./recovery-screen";
import { SetupScreen } from "./setup-screen";

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const [user, { masuk, drive }] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) return <LoginScreen result={masuk === "gagal" || masuk === "batal" ? masuk : undefined} />;

  const [connection, { name }] = await Promise.all([getConnection(user), getProfile(user)]);
  const fileName = spreadsheetName(name);
  const result = isDriveResult(drive) ? drive : undefined;

  if (!connection) {
    return (await isInterrupted(user)) ? <InterruptedScreen result={result} /> : <ConnectScreen fileName={fileName} result={result} />;
  }
  if (connection.step !== "done") return <SetupScreen fileName={fileName} firstStep={connection.step} />;

  const sheet = await getSheetStatus(user, connection).catch((error: unknown) => {
    if (error instanceof GoogleDisconnectedError) return { state: "interrupted" as const };
    console.error("Sheet tidak bisa dibaca:", error instanceof Error ? error.name : "tidak dikenal");
    return { state: "unknown" as const };
  });
  switch (sheet.state) {
    case "interrupted":
      return <InterruptedScreen result={result} />;
    case "trashed":
      return <TrashedScreen fileName={sheet.name ?? fileName} />;
    case "missing":
      return <MissingScreen fileName={fileName} />;
    case "empty":
      return redirect("/app/sheet-selesai");
    default:
      // Sementara ke Akun Google sampai Beranda dan layar gagal memuat ada di tahap 2.
      return redirect("/app/akun");
  }
}
