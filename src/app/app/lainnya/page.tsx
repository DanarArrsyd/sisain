import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { MoreScreen } from "./more-screen";

export default async function MorePage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const connection = await getConnection(user);
  if (connection?.step !== "done" || !connection.spreadsheetId) redirect("/app");
  return <MoreScreen spreadsheetId={connection.spreadsheetId} />;
}
