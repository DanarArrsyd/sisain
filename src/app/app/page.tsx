import { getProfile, getSessionUser } from "@/server/auth/session";
import { getConnection, isInterrupted } from "@/server/google/connection";
import { isDriveResult } from "@/server/google/drive-result";
import { spreadsheetName } from "@/server/sheet/spreadsheet-name";
import { ConnectScreen } from "./connect-screen";
import { LoginScreen } from "./login-screen";
import { HomeScreen } from "./home-screen";
import { InterruptedScreen } from "./recovery-screen";
import { SetupScreen } from "./setup-screen";

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const [user, { masuk, drive }] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) return <LoginScreen result={masuk === "gagal" || masuk === "batal" ? masuk : undefined} />;

  const [connection, { name, timeZone }] = await Promise.all([getConnection(user), getProfile(user)]);
  const fileName = spreadsheetName(name);
  const result = isDriveResult(drive) ? drive : undefined;

  if (!connection) {
    return (await isInterrupted(user)) ? <InterruptedScreen result={result} /> : <ConnectScreen fileName={fileName} result={result} />;
  }
  if (connection.step !== "done") return <SetupScreen userId={user.id} fileName={fileName} firstStep={connection.step} />;

  return <HomeScreen userId={user.id} timeZone={timeZone} fileName={fileName} />;
}
