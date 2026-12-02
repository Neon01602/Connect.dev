import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DashboardClient from "./dashboard-client";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const userName = user.profile?.displayName || user.email.split("@")[0];
  return <DashboardClient userName={userName} userId={user.id} />;
}
