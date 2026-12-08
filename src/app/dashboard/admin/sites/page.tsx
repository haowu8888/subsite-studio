import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listSitesForAdmin } from "@/lib/admin-sites";
import { Navbar } from "@/components/Navbar";
import { AdminSitesClient } from "@/components/dashboard/AdminSitesClient";

export const dynamic = "force-dynamic";

export default async function AdminSitesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard/admin/sites");
  }
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const initial = await listSitesForAdmin({});

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} />
      <AdminSitesClient initial={initial} />
    </div>
  );
}
