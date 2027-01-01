import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPassUiState } from "@/lib/pass/ui";
import { getAdminOverviewData } from "@/lib/admin-audit";
import { Navbar } from "@/components/Navbar";
import { AdminOverviewClient } from "@/components/dashboard/AdminOverviewClient";

export default async function AdminOverviewPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/admin/overview");
  }
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [pass, data] = await Promise.all([
    getPassUiState(user),
    getAdminOverviewData(),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
      <AdminOverviewClient data={data} />
    </div>
  );
}
