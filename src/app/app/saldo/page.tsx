import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import { AccountsScreen } from "./accounts-screen";

export default async function AccountsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  return <AccountsScreen userId={user.id} />;
}
