import { getSessionUser } from "@/server/auth/session";
import { AccountScreen } from "./account-screen";
import { LoginScreen } from "./login-screen";

export default async function AppPage({ searchParams }: PageProps<"/app">) {
  const user = await getSessionUser();
  if (user) return <AccountScreen email={user.email} />;

  const { masuk } = await searchParams;
  return <LoginScreen result={masuk === "gagal" || masuk === "batal" ? masuk : undefined} />;
}
