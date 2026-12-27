import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import { tabs } from "@/server/sheet/schema";
import { IssuesScreen } from "./issues-screen";

export default async function IssuesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const sheetIds = Object.fromEntries(Object.values(tabs).map(({ title, sheetId }) => [title, sheetId]));
  return <IssuesScreen userId={user.id} sheetIds={sheetIds} mainTab={tabs.transactions.title} />;
}
