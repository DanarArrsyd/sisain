import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { AccountForm } from "./account-form";

export default async function NewAccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  if ((await getConnection(user))?.step !== "done") redirect("/app");
  return <AccountForm userId={user.id} />;
}
