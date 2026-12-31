import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import { HistoryScreen } from "./history-screen";

export default async function HistoryPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  return <HistoryScreen userId={user.id} />;
}
