import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth/session";
import { PaydayScreen } from "./payday-screen";

export default async function PaydayPage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  return <PaydayScreen userId={user.id} />;
}
