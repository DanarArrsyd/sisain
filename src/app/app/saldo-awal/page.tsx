import { redirect } from "next/navigation";
import { PocketScreen } from "@/components/pocket-screen";
import { StepTitle } from "@/components/step-title";
import { todayIn } from "@/domain/date";
import { getProfile, getSessionUser } from "@/server/auth/session";
import { getConnection } from "@/server/google/connection";
import { BalanceForm } from "./balance-form";

export default async function InitialBalancePage() {
  const user = await getSessionUser();
  if (!user) redirect("/app");
  const [connection, { timeZone }] = await Promise.all([getConnection(user), getProfile(user)]);
  if (connection?.step !== "done") redirect("/app");

  return (
    <PocketScreen top={<StepTitle step={3}>Isi saldo awal</StepTitle>}>
      <BalanceForm userId={user.id} today={todayIn(timeZone, new Date())} />
    </PocketScreen>
  );
}
