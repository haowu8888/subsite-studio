import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listReportsForAdmin } from "@/lib/site-reports";
import { getPassUiState } from "@/lib/pass/ui";
import { Navbar } from "@/components/Navbar";
import { AdminReportsClient } from "@/components/dashboard/AdminReportsClient";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/admin/reports");
  }
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [reports, pass] = await Promise.all([
    listReportsForAdmin(),
    getPassUiState(user),
  ]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} pass={pass} />
      <AdminReportsClient initialReports={reports} />
    </div>
  );
}
