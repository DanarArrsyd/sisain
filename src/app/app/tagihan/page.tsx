import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import { BillsScreen } from "./bills-screen";

export default async function BillsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  return <BillsScreen userId={user.id} />;
}
